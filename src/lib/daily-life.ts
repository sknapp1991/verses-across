/**
 * Food and daily life: research for the private lab (my brother, Nov 30, hub 5b66eaa8). What people ate and how they
 * ate it, the food laws and how traditions keep them today, the farming year, houses, clothes, water, travel, work,
 * marriage, burial, time, money and measures. Read by src/components/daily-life-view.tsx.
 *
 * A reference is a short string: "gen 18:1-8", "rut 3", or "q 2:173" for the Qur'an (Pickthall on disk). Book ids are
 * the site's own (data/catalog.json). Every reference and every quoted phrase was checked against the KJV (and
 * Pickthall) on disk on Nov 30. Archaeology, money values and measures are approximate and hedged: they varied by
 * period and place, and scholars give different figures. Views are attributed to those who hold them, never ranked.
 */
import { readHref, type BookRef } from "./catalog";

export type Ref = string;
/** One topic: what the text says (t), what archaeology or scholarship adds (note, hedged), and the passages. */
export type Item = { name: string; t: string; refs?: Ref[]; note?: string };
export type Group = { id: string; title: string; intro?: string; keyVerse?: Ref; items: Item[] };
export type View = { who: string; t: string; refs?: Ref[] };

/* ---------------- references ---------------- */

const ABBR: Record<string, string> = {
  gen: "Gen", exo: "Ex", lev: "Lev", num: "Num", deu: "Deut", jos: "Josh", jdg: "Judg", rut: "Ruth", "1sa": "1 Sam",
  "2sa": "2 Sam", "1ki": "1 Kgs", "2ki": "2 Kgs", "2ch": "2 Chr", ezr: "Ezra", neh: "Neh", est: "Esth", job: "Job",
  psa: "Ps", pro: "Prov", ecc: "Eccl", sng: "Song", isa: "Isa", jer: "Jer", lam: "Lam", ezk: "Ezek", dan: "Dan",
  jol: "Joel", amo: "Amos", jon: "Jonah", mic: "Mic", zec: "Zech", "2ma": "2 Macc", mat: "Matt", mrk: "Mark",
  luk: "Luke", jhn: "John", act: "Acts", rom: "Rom", "1co": "1 Cor", gal: "Gal", col: "Col", "1ti": "1 Tim", heb: "Heb",
  jas: "Jas", rev: "Rev", q: "Qur'an",
};

export type Parsed = { book: string; work: "bible" | "quran"; chapter: number; verse?: number; endChapter?: number; endVerse?: number };

/** "rut 3:2-7" → its parts. Throws on a malformed reference or an unknown book id, so a typo can't hide as a dead link. */
export function parseRef(ref: Ref): Parsed {
  const m = /^([0-9a-z]+) (\d+)(?::(\d+))?(?:-(\d+)(?::(\d+))?)?$/.exec(ref);
  if (!m) throw new Error(`daily-life.ts: malformed reference "${ref}"`);
  if (!ABBR[m[1]]) throw new Error(`daily-life.ts: unknown book id "${m[1]}" in "${ref}"`);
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

/** "Ruth 3:2-7", "Qur'an 2:173". */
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

/* ---------------- 1. food ---------------- */

export const FOOD: Group[] = [
  {
    id: "staples",
    title: "The staples: corn, wine and oil",
    intro: "Three things come up together again and again as the blessing of the land: grain, wine and olive oil. In the KJV \"corn\" means grain (wheat and barley), not maize.",
    keyVerse: "deu 7:13",
    items: [
      {
        name: "Bread and grain",
        t: "Bread was the meal: to \"eat bread\" means to have a meal. Wheat made the better bread; barley was cheaper and hardier, the poor man's loaf, and the boy at the feeding of the five thousand had \"five barley loaves\". Grain was also eaten roasted (\"parched corn\") or cooked as porridge. Grinding was daily work, usually women's, which is why a millstone could not be taken in pledge: it was someone's life.",
        refs: ["gen 3:19", "psa 104:15", "jhn 6:9", "rut 2:14", "deu 24:6", "mat 24:41", "mat 6:11", "ezk 4:9"],
        note: "Archaeologists find hand-grinding stones (a lower saddle quern and an upper rubbing stone) in almost every Iron Age house, and later rotary mills. Many estimates put grain products at over half of the calories in the ordinary diet; the exact share is debated.",
      },
      {
        name: "Wine",
        t: "Wine was an everyday drink and a sign of joy and plenty. Noah plants the first vineyard; the Psalm praises \"wine that maketh glad the heart of man\"; the first sign in John is water made wine at Cana. The Bible also warns against drunkenness. New wine went into new wineskins (KJV \"bottles\"), since old skins would split.",
        refs: ["gen 9:20-21", "psa 104:15", "jhn 2:3-10", "pro 20:1", "mat 9:17"],
        note: "Rock-cut winepresses (a treading floor draining into a collecting vat) are common across the hill country. In Greek and Roman custom wine was usually mixed with water, and 2 Maccabees mentions the practice; how far Israelites did the same in earlier periods is uncertain.",
      },
      {
        name: "Olive oil",
        t: "Oil was food, fuel for lamps, medicine and cosmetic. The widow of Zarephath has \"an handful of meal in a barrel, and a little oil in a cruse\": flour and oil were the bread of the poor. The Samaritan pours in \"oil and wine\" on the wounded man. The finest, \"pure oil olive beaten\", went to the Tabernacle lamp.",
        refs: ["deu 8:8", "1ki 17:12", "luk 10:34", "exo 27:20", "psa 23:5"],
        note: "At Tel Miqne (Ekron), a Philistine city, excavators found well over a hundred olive presses from about the 7th century BCE, one of the largest oil-producing centres known from the ancient Near East.",
      },
    ],
  },
  {
    id: "fruits",
    title: "Fruits: the seven species",
    intro: "Deuteronomy 8:8 lists the seven things the good land is known for: wheat, barley, vines, figs, pomegranates, olives and \"honey\". Jewish tradition calls them the seven species.",
    keyVerse: "deu 8:8",
    items: [
      { name: "Figs", t: "To sit \"under his vine and under his fig tree\" was the picture of peace. Figs were eaten fresh and pressed into cakes that kept for travel: Abigail brings \"two hundred cakes of figs\". Isaiah has a lump of figs laid on Hezekiah's boil. Jesus looks for figs out of season, \"for the time of figs was not yet\".", refs: ["1ki 4:25", "mic 4:4", "1sa 25:18", "isa 38:21", "mrk 11:13"], note: "Carbonised figs from Gilgal near Jericho, about 11,000 years old, are often cited as among the earliest evidence of a cultivated plant (the claim is debated). The sycomore fig of Amos and Zacchaeus is a different, humbler tree." },
      { name: "Sycomore figs", t: "Amos calls himself \"a gatherer of sycomore fruit\"; Zacchaeus climbs a sycomore tree. This is the fig-mulberry, not the English sycamore.", refs: ["amo 7:14", "luk 19:4"], note: "Its fruit was cheap food for the poor; many scholars think Amos's work was nicking the fruit so it would ripen, a practice still known in Egypt (an interpretation of the Hebrew)." },
      { name: "Grapes and raisins", t: "The spies carry one cluster of grapes on a staff between two men. A passer-by could eat grapes in a neighbour's vineyard, but not fill a vessel. Dried grapes kept: Abigail brings \"an hundred clusters of raisins\".", refs: ["num 13:23", "deu 23:24", "1sa 25:18"] },
      { name: "Pomegranates", t: "Brought back by the spies, and embroidered round the hem of the high priest's robe, alternating with golden bells; a picture of beauty in the Song of Songs.", refs: ["num 13:23", "exo 28:33-34", "sng 4:3"] },
      { name: "Dates and palms", t: "Dates are not named in the KJV, but palms are everywhere: seventy palm trees at the oasis of Elim, and Jericho is \"the city of palm trees\". Many scholars think the 'honey' of the seven species is date syrup.", refs: ["exo 15:27", "deu 34:3"], note: "The date palm grows best in the hot Jordan valley and around the Dead Sea. A 2,000-year-old date seed from Masada was germinated in 2005 and grew into a tree nicknamed Methuselah." },
      { name: "Olives", t: "Olives were beaten from the tree with sticks, and what was left belonged to \"the stranger, for the fatherless, and for the widow\". Most went to the press; some were cured and eaten. Psalm 128 pictures children \"like olive plants round about thy table\".", refs: ["deu 24:20", "jdg 9:8-9", "psa 128:3"] },
      { name: "Nuts", t: "Jacob sends the governor of Egypt (Joseph, though he does not know it) \"a little honey, spices, and myrrh, nuts, and almonds\" from Canaan; Aaron's rod buds and yields almonds.", refs: ["gen 43:11", "num 17:8"] },
    ],
  },
  {
    id: "vegetables",
    title: "Vegetables and pulses",
    intro: "Beans and lentils were the everyday protein; garden vegetables and wild herbs filled out the pot.",
    keyVerse: "num 11:5",
    items: [
      { name: "Lentils", t: "Esau sells his birthright for \"pottage of lentiles\" (the KJV spelling), a red stew. Lentils and beans come to David in the wilderness, and one of David's heroes defends \"a piece of ground full of lentiles\".", refs: ["gen 25:29-34", "2sa 17:28", "2sa 23:11"] },
      { name: "Leeks, onions and garlic", t: "In the wilderness Israel remembers Egypt's food: \"the cucumbers, and the melons, and the leeks, and the onions, and the garlick\".", refs: ["num 11:5"], note: "Egyptian tomb paintings and texts show onions, leeks and garlic as common food for workers; Herodotus later claimed an inscription on the Great Pyramid recorded what was spent on radishes, onions and garlic for the builders (his story, not confirmed)." },
      { name: "Pulse and herbs", t: "Daniel asks for \"pulse to eat, and water to drink\" (seeds or vegetables) rather than the king's food. \"Better is a dinner of herbs where love is, than a stalled ox and hatred therewith.\" Passover lamb is eaten with bitter herbs.", refs: ["dan 1:12", "pro 15:17", "exo 12:8"] },
      { name: "Seasonings", t: "Pharisees tithed \"mint and anise and cummin\" (anise is probably dill); the mustard seed grows into a tree; Isaiah describes how fitches and cummin are beaten out with a staff and a rod, not run over with a cart wheel.", refs: ["mat 23:23", "mat 13:31-32", "isa 28:25-27"] },
    ],
  },
  {
    id: "meat",
    title: "Meat",
    intro: "For most families meat was not daily food. It came at feasts, for guests, and from sacrifices, where much of the animal was eaten by the worshippers.",
    keyVerse: "luk 15:23",
    items: [
      { name: "For guests and feasts", t: "Abraham runs to the herd for \"a calf tender and good\" for his three guests. The father of the prodigal says \"bring hither the fatted calf, and kill it\". Amos condemns the rich who \"eat the lambs out of the flock, and the calves out of the midst of the stall\" as everyday luxury.", refs: ["gen 18:7", "luk 15:23", "amo 6:4", "1ki 4:22-23"] },
      { name: "Sacrifice and meals", t: "In the peace offering only the fat and certain parts were burned; the priest took his share and the worshipper's household ate the rest, the same day for a thanksgiving offering, or by the next day for a vow or freewill offering. Eli's sons are condemned for grabbing meat from the pot. Deuteronomy allows animals to be slaughtered and eaten at home, away from the altar, \"whatsoever thy soul lusteth after\", as long as the blood is poured out.", refs: ["lev 7:15-18", "lev 7:31-34", "1sa 2:13-16", "deu 12:15-16", "deu 12:20-24"], note: "Animal bones from Iron Age sites are mostly sheep and goat, fewer cattle; pig bones are almost absent in the highland villages usually identified as Israelite, though common at Philistine sites. Scholars debate what that pattern shows." },
    ],
  },
  {
    id: "fish",
    title: "Fish",
    keyVerse: "jhn 21:9",
    items: [
      { name: "Galilee's fish", t: "Several disciples were fishermen on the Sea of Galilee. The feeding stories pair bread with fish, and after the resurrection Jesus cooks fish on \"a fire of coals\" and eats \"a piece of a broiled fish\". Men of Tyre sold fish in Jerusalem on the Sabbath in Nehemiah's day.", refs: ["mat 4:18-21", "mat 14:17", "jhn 21:9-13", "luk 24:42", "neh 13:16"], note: "Fish were salted and dried to travel. Magdala, on the lake, is often linked with the Greek name Taricheae (\"salted fish\" works), though the identification is not certain." },
      { name: "\"St Peter's fish\"", t: "Peter finds a coin in the mouth of the first fish he catches. The Gospel never names the species.", refs: ["mat 17:27"], note: "Restaurants around the lake today serve tilapia as \"St Peter's fish\". That is a modern and traditional name only: some naturalists have suggested other fish (such as a barbel), and nothing in the text settles it." },
      { name: "The net", t: "A dragnet brings in fish \"of every kind\", and the bad are thrown away: under the food laws only fish with fins and scales were clean.", refs: ["mat 13:47-48", "lev 11:9-12"] },
    ],
  },
  {
    id: "more",
    title: "Honey, milk, salt and locusts",
    keyVerse: "exo 3:8",
    items: [
      { name: "Honey", t: "\"A land flowing with milk and honey.\" Samson finds bees and honey in a lion's carcass; Jonathan dips his staff in a honeycomb; God's judgments are \"sweeter also than honey and the honeycomb\". Honey could not be burned on the altar.", refs: ["exo 3:8", "jdg 14:8-9", "1sa 14:27", "psa 19:10", "lev 2:11"], note: "The Hebrew devash covers both bees' honey and thick fruit syrup (from dates, figs or grapes); many scholars think \"milk and honey\" and the seven species mean mostly date syrup, while the Samson and Jonathan stories are clearly bees. At Tel Rehov archaeologists found an apiary of clay hives from about the 10th to 9th century BCE, the oldest apiary yet found by archaeologists." },
      { name: "Milk, butter and cheese", t: "Mostly goats' and sheep's milk. Abraham serves \"butter, and milk\"; Jael gives Sisera milk and \"butter in a lordly dish\"; David carries \"ten cheeses\" to his brothers' captain.", refs: ["gen 18:8", "jdg 4:19", "jdg 5:25", "1sa 17:18", "pro 27:27", "pro 30:33"], note: "The KJV's \"butter\" (Hebrew hem'ah) was probably curds or a yoghurt-like soured milk, which keeps in a hot climate; true butter would melt." },
      { name: "Salt", t: "Every grain offering was salted, and salt stands for a covenant that lasts: \"a covenant of salt for ever\". \"Can that which is unsavoury be eaten without salt?\" Jesus calls his followers \"the salt of the earth\".", refs: ["lev 2:13", "num 18:19", "job 6:6", "mat 5:13", "col 4:6"], note: "Salt came mainly from the Dead Sea (\"the salt sea\") and its shore, and was used to preserve as well as season." },
      { name: "Locusts", t: "Of the insects, the locust, the bald locust, the beetle and the grasshopper may be eaten \"after his kind\". John the Baptist lived on \"locusts and wild honey\".", refs: ["lev 11:21-22", "mat 3:4", "mrk 1:6"], note: "Locusts are still eaten in parts of the Middle East and Africa, and Yemenite Jewish tradition kept the knowledge of which kinds are permitted. An old minority view took John's \"locusts\" as carob pods (hence the name \"St John's bread\"), but most scholars read insects." },
    ],
  },
  {
    id: "manna",
    title: "Manna and quail",
    keyVerse: "exo 16:31",
    items: [
      { name: "Manna", t: "Bread from heaven in the wilderness: \"like coriander seed, white; and the taste of it was like wafers made with honey\". Gathered each morning, double on the sixth day, none on the Sabbath; it melted in the sun and bred worms if kept. It stopped the day after Israel ate the produce of Canaan. Jesus calls himself \"the bread of life\" in answer to it.", refs: ["exo 16:14-31", "num 11:7-9", "jos 5:12", "psa 78:24", "jhn 6:31-35"], note: "Some have suggested a natural source, such as the sweet honeydew produced by insects feeding on tamarisk in Sinai, still called man by local people; others point out that it does not match the quantities or the Sabbath pattern. The text presents it as a gift of God." },
      { name: "Quail", t: "Quail cover the camp at evening; later a wind brings quail in such numbers that the people gorge, and a plague follows at Kibroth-hattaavah, a name usually explained as 'graves of craving'.", refs: ["exo 16:13", "num 11:31-34"], note: "Quail migrate across Sinai in spring and autumn, often landing exhausted; netting them on the Mediterranean coast was practised into modern times." },
    ],
  },
];

/* ---------------- 2. food laws ---------------- */

export const LAWS: Group[] = [
  {
    id: "clean",
    title: "Clean and unclean animals",
    keyVerse: "lev 11:3",
    items: [
      { name: "Land animals", t: "Animals that both part the hoof and chew the cud may be eaten. The camel, the coney, the hare and the swine fail one test or the other.", refs: ["lev 11:2-8", "deu 14:4-8"] },
      { name: "Water creatures", t: "\"Whatsoever hath fins and scales\" may be eaten; shellfish and eels do not qualify.", refs: ["lev 11:9-12", "deu 14:9-10"] },
      { name: "Birds", t: "No rule is given, only a list of birds not to eat, mostly birds of prey and carrion birds, plus the bat.", refs: ["lev 11:13-19", "deu 14:11-20"] },
      { name: "Insects and creeping things", t: "Flying insects are unclean except the leaping kinds; creeping things on the ground are not eaten.", refs: ["lev 11:20-23", "lev 11:41-42"] },
      { name: "Why?", t: "The text itself gives holiness as the reason: \"be holy; for I am holy\". Readers have proposed health, separation from the nations, or a symbolic order of creation; none of these is stated in the text.", refs: ["lev 11:44-45", "lev 20:25-26"], note: "The anthropologist Mary Douglas argued that unclean animals are those that do not fit their category cleanly; Maimonides (12th century) gave health and moral reasons. These are interpretations." },
      { name: "What died of itself", t: "An Israelite may not eat an animal that died naturally, but may give or sell it to a stranger or foreigner.", refs: ["deu 14:21", "lev 17:15"] },
    ],
  },
  {
    id: "blood",
    title: "Blood",
    keyVerse: "lev 17:11",
    items: [
      { name: "To Noah, for everyone", t: "After the flood every living thing is given for food, \"But flesh with the life thereof, which is the blood thereof, shall ye not eat.\" Jewish tradition counts this among the laws for all humanity (the Noahide laws).", refs: ["gen 9:3-4"] },
      { name: "In the law", t: "\"For the life of the flesh is in the blood\": it belongs to God and to the altar, so it is poured out and covered with dust. Saul's army sins by eating \"with the blood\" after a battle.", refs: ["lev 17:10-14", "deu 12:23-24", "1sa 14:32-34"] },
    ],
  },
  {
    id: "kid",
    title: "\"Thou shalt not seethe a kid in his mother's milk\"",
    keyVerse: "exo 23:19",
    items: [
      { name: "The verse, three times", t: "Twice beside the firstfruits brought to the house of the LORD, once at the end of the food laws.", refs: ["exo 23:19", "exo 34:26", "deu 14:21"] },
      { name: "How Jewish tradition developed it", t: "The rabbis read the triple command as three prohibitions: cooking meat with milk, eating it, and benefiting from it (Talmud, Hullin 115b). From there come the separate dishes for meat and dairy and the waiting time between them, by custom anywhere from one to six hours depending on community. Poultry was included by rabbinic decree; fish is not counted as meat.", note: "Karaite Jews read the verse more literally. Maimonides suggested it opposed an idolatrous practice; a Ugaritic text once cited for such a rite is now read differently by most scholars. The purpose remains debated." },
      { name: "Kashrut today", t: "Kashrut ('fitness') is the whole system: permitted animals, slaughter by shechitah, removing blood by salting or broiling, and keeping meat and milk apart. Orthodox Jews keep it fully, Conservative (Masorti) Judaism teaches it as binding, and Reform Judaism treats it as a personal choice; many Jews keep some of it." },
    ],
  },
  {
    id: "nt",
    title: "The New Testament discussion",
    keyVerse: "act 10:15",
    items: [
      { name: "Mark 7", t: "Asked why his disciples eat with unwashed hands, Jesus says nothing entering from outside defiles, because it goes into the belly and out, \"purging all meats\" (KJV).", refs: ["mrk 7:1-5", "mrk 7:15", "mrk 7:18-19"], note: "Most modern translations read the last phrase as Mark's comment, \"Thus he declared all foods clean\". Many Christians take that as setting aside the food laws. Some scholars and Messianic Jewish readers argue the dispute is about handwashing and ritual purity, not which animals may be eaten. The Greek can be taken either way. The KJV also follows manuscripts with a slightly different form of the participle." },
      { name: "Peter's vision (Acts 10)", t: "On a rooftop Peter sees a sheet of every kind of animal and hears \"What God hath cleansed, that call not thou common.\" He then applies it to people: \"God hath shewed me that I should not call any man common or unclean.\"", refs: ["act 10:9-16", "act 10:28", "act 11:5-10"], note: "Readers differ on whether the vision is about food as well as people, or only about welcoming Gentiles." },
      { name: "The Jerusalem council (Acts 15)", t: "Gentile believers are asked to abstain \"from meats offered to idols, and from blood, and from things strangled, and from fornication\".", refs: ["act 15:19-20", "act 15:28-29"], note: "Many see these as drawn from the laws for strangers in Leviticus 17-18; others link them to the Noahide laws. The Eastern Orthodox tradition has historically kept the ban on blood; most Western churches read it as a measure for that time." },
      { name: "Romans 14", t: "\"I know, and am persuaded by the Lord Jesus, that there is nothing unclean of itself\", yet do not destroy a weaker brother with your food.", refs: ["rom 14:2-3", "rom 14:14", "rom 14:20-21"] },
      { name: "1 Corinthians 8 to 10", t: "Meat sold after being sacrificed to idols: an idol is nothing, but love limits freedom. \"Whatsoever is sold in the shambles, that eat, asking no question for conscience sake\", unless someone points out it was offered to an idol.", refs: ["1co 8:4-13", "1co 10:25-31"] },
      { name: "Other passages", t: "Paul confronts Peter for drawing back from eating with Gentiles at Antioch; Colossians says let no man judge you in meat or drink; 1 Timothy says \"every creature of God is good\".", refs: ["gal 2:11-14", "col 2:16", "1ti 4:3-5"] },
    ],
  },
];

/** How the food laws are understood today. */
export const TODAY: View[] = [
  { who: "Jewish tradition", t: "The food laws are part of the covenant with Israel and are binding on Jews (how strictly varies by movement, as above). Non-Jews are not expected to keep kashrut; the Noahide laws ask only that they not eat flesh torn from a living animal.", refs: ["gen 9:4"] },
  { who: "Most Christian churches", t: "Catholic, Orthodox and most Protestant churches teach that the food laws are not binding on Christians, citing Mark 7, Acts 10 and Paul. Fasting rules (such as Lent, or the Orthodox fasts) are separate and are not about clean and unclean.", refs: ["mrk 7:19", "act 10:15", "rom 14:14"] },
  { who: "Torah-observant Christians", t: "Some Christian groups, such as parts of the Hebrew Roots movement, hold that the food laws still apply to all believers, and keep them.", refs: ["lev 11:44-45"] },
  { who: "Seventh-day Adventists", t: "Avoid the meats Leviticus 11 calls unclean, which they see as health guidance still valid; many are vegetarian.", refs: ["lev 11:7"] },
  { who: "Ethiopian and Eritrean Orthodox", t: "Traditionally avoid pork and keep other Old Testament food customs alongside Christian fasting." },
  { who: "Messianic Jews", t: "Practice varies; many keep a form of kashrut as Jewish identity rather than as a condition of salvation." },
];

/** Islamic food law, briefly, for comparison (Pickthall). */
export const HALAL: Item[] = [
  { name: "What is forbidden", t: "\"He hath forbidden you only carrion, and blood, and swineflesh, and that which hath been immolated to (the name of) any other than Allah.\" A longer list adds the strangled, the dead through beating or a fall, the gored and what wild beasts have devoured, unless slaughtered in time. Necessity excuses. Meat must be slaughtered in God's name: \"eat not of that whereon Allah's name hath not been mentioned\".", refs: ["q 2:173", "q 5:3", "q 6:145", "q 6:121"] },
  { name: "The food of the People of the Book", t: "\"The food of those who have received the Scripture is lawful for you, and your food is lawful for them.\" Muslim scholars differ on how far this covers meat slaughtered by Jews and Christians today.", refs: ["q 5:5"] },
  { name: "Compared", t: "Halal shares the Torah's bans on blood, pork and carrion, and Acts 15's bans on blood, what is strangled and what was offered to idols. It has no rule on meat with milk; on shellfish, the Hanafi school generally permits only fish, while the others allow shellfish; wine and intoxicants are forbidden, while the Bible forbids wine only to some (priests on duty, Nazirites).", refs: ["q 5:90", "lev 10:9", "num 6:3"] },
];

/* ---------------- 3. meals and hospitality ---------------- */

export const MEALS: Item[] = [
  { name: "Abraham's guests", t: "Three strangers appear at the heat of the day. Abraham runs to meet them, offers water for their feet and \"a morsel of bread\", then has Sarah bake cakes from fine meal, kills a calf, and stands by them under the tree while they eat. Hebrews remembers it: \"some have entertained angels unawares\".", refs: ["gen 18:1-8", "heb 13:2"] },
  { name: "Hospitality as a duty", t: "Lot presses the angels to stay; Rebekah's family feeds Abraham's servant and his camels; Job says \"The stranger did not lodge in the street\". The old man of Gibeah takes in the Levite when no one else will.", refs: ["gen 19:1-3", "gen 24:31-33", "job 31:32", "jdg 19:15-21"] },
  { name: "Sitting and reclining", t: "Older stories have people sit to eat (Joseph's brothers \"sat down to eat bread\"). By the New Testament, feasts were eaten reclining on one elbow with the feet out behind, which is how a woman could stand \"at his feet behind him weeping\", and how the beloved disciple could lean \"on Jesus' bosom\".", refs: ["gen 37:25", "1sa 20:25", "amo 6:4", "luk 7:37-38", "jhn 13:23-25"], note: "Reclining on couches was Greek and Roman custom, taken up for formal meals; ordinary daily meals were probably eaten sitting on mats. Later Jewish practice reclined at the Passover meal as a sign of freedom (Mishnah Pesachim 10:1)." },
  { name: "The order of a meal", t: "Hands were washed (a Pharisaic custom Mark explains for his readers). The host gave thanks and broke the bread; food was shared from a common dish, and a morsel (KJV \"sop\") dipped and handed to a guest was a mark of favour.", refs: ["mrk 7:3", "mat 14:19", "luk 24:30", "rut 2:14", "mat 26:23", "jhn 13:26"], note: "The blessings over bread and wine known from rabbinic sources are later in their written form; how far they were fixed in Jesus' time is debated." },
  { name: "Bread, salt and covenant", t: "Eating together bound people: Jacob and Laban eat on the heap of witness, and \"a covenant of salt\" means one that lasts. Betrayal by someone \"which did eat of my bread\" is the deepest kind, a line John applies to Judas.", refs: ["gen 31:46", "gen 31:54", "num 18:19", "2ch 13:5", "psa 41:9", "jhn 13:18"] },
  { name: "Foot washing", t: "People walked dusty roads in sandals, so a host offered water for the feet; washing another's feet was a servant's job. Jesus notes Simon gave him \"no water for my feet\", then washes his disciples' feet himself.", refs: ["gen 18:4", "gen 24:32", "1sa 25:41", "luk 7:44", "jhn 13:4-15", "1ti 5:10"] },
  { name: "The place of honour", t: "Guests were seated by rank. Jesus tells guests to take the lowest room, so the host may say \"Friend, go up higher\"; Proverbs gives the same advice. He criticises those who love \"the uppermost rooms at feasts\".", refs: ["luk 14:7-11", "pro 25:6-7", "mat 23:6", "1sa 9:22"] },
  { name: "Anointing", t: "A host might anoint a guest's head with oil: \"thou anointest my head with oil\". Jesus notes Simon did not, but the woman anointed his feet.", refs: ["psa 23:5", "luk 7:46"] },
  { name: "Feasts and weddings", t: "A wedding feast could last a week (\"fulfil her week\"; Samson's seven days). At Cana the wine runs out, and the governor of the feast remarks that the good wine usually comes first. Jesus' parables use the wedding feast, the guests' garments and the bridesmaids' lamps.", refs: ["gen 29:22-27", "jdg 14:10-12", "jhn 2:1-10", "mat 22:2-14", "mat 25:1-10"] },
];

/* ---------------- 4. the farming year ---------------- */

export type Season = { name: string; when: string; t: string; refs?: Ref[]; note?: string };

export const YEAR: Season[] = [
  { name: "The early rain", when: "About October to November", t: "The first rains soften the ground after the dry summer. Without them nothing can be sown. Deuteronomy promises \"the first rain and the latter rain\" for faithfulness.", refs: ["deu 11:14", "jol 2:23", "jer 5:24", "jas 5:7"] },
  { name: "Ploughing", when: "After the early rain", t: "With oxen and a light wooden plough, sometimes iron-tipped. Elisha is ploughing with twelve yoke of oxen when Elijah calls him. An ox and an ass were not to be yoked together. \"No man, having put his hand to the plough, and looking back, is fit for the kingdom of God.\"", refs: ["1ki 19:19", "deu 22:10", "pro 20:4", "luk 9:62"] },
  { name: "Sowing", when: "About November to January", t: "Seed scattered by hand: grain first, then later sowings. Isaiah describes the farmer's skill, who will \"cast in the principal wheat and the appointed barley\", each in its place. The sower of the parable throws widely.", refs: ["isa 28:24-26", "ecc 11:6", "psa 126:5-6", "mat 13:3-8"], note: "Scholars disagree whether fields were usually ploughed before or after sowing; both may have happened." },
  { name: "The latter rain", when: "About March to April", t: "Late showers that fill out the grain before harvest.", refs: ["deu 11:14", "jer 5:24", "jas 5:7"] },
  { name: "Barley harvest", when: "About April", t: "The first harvest, tied to Passover and the waved sheaf of firstfruits. Ruth and Naomi reach Bethlehem \"in the beginning of barley harvest\". In the plague of hail, flax and barley were struck, but wheat was not yet up.", refs: ["rut 1:22", "lev 23:10-11", "exo 9:31-32", "2sa 21:9"] },
  { name: "Wheat harvest", when: "About May to June", t: "Seven weeks after the barley, ending at the Feast of Weeks with \"the firstfruits of wheat harvest\". Ruth gleans \"unto the end of barley harvest and of wheat harvest\".", refs: ["exo 34:22", "rut 2:23", "1sa 12:17", "jdg 15:1"] },
  { name: "Threshing", when: "Through the summer", t: "Sheaves were spread on a hard, open threshing floor and trodden by oxen or crushed with a sledge. \"Thou shalt not muzzle the ox when he treadeth out the corn.\" Boaz sleeps at the threshing floor to guard the grain; David buys Araunah's threshing floor, the future site of the Temple. Gideon threshes in a winepress, hidden from raiders.", refs: ["deu 25:4", "rut 3:2-7", "2sa 24:18-24", "jdg 6:11", "isa 41:15"] },
  { name: "Winnowing", when: "Evening breezes", t: "The threshed mix was tossed into the wind with a fork or shovel: the grain fell, the chaff blew away. Boaz \"winnoweth barley to night\"; John the Baptist pictures one \"whose fan is in his hand\"; the wicked are \"like the chaff which the wind driveth away\".", refs: ["rut 3:2", "mat 3:12", "psa 1:4"] },
  { name: "Summer fruit and the grape harvest", when: "About July to September", t: "Figs, then grapes. Families might live in booths in the vineyards. Grapes were trodden in a winepress with singing; Isaiah's song of the vineyard describes the tower, the hedge and the press.", refs: ["amo 8:1-2", "isa 5:1-7", "jdg 9:27", "isa 63:2-3", "lev 26:5"], note: "The Gezer calendar, a small limestone tablet usually dated to the 10th century BCE, lists the farming months in order: ingathering, sowing, late sowing, flax, barley harvest, harvest and measuring, vine tending, summer fruit (readings of some words vary)." },
  { name: "Olive pressing", when: "About September to November", t: "Olives were beaten down and crushed, then pressed with heavy beams and stones. Micah warns of treading olives but not anointing with the oil. Gethsemane's name is usually explained as 'oil press'.", refs: ["deu 24:20", "isa 17:6", "mic 6:15", "mat 26:36"] },
  { name: "Gleaning", when: "Every harvest", t: "Field corners, dropped stalks, the forgotten sheaf and the last grapes and olives were left for the poor, the stranger, the fatherless and the widow. Ruth lives on it, and Boaz tells his men to let handfuls fall on purpose. Travellers could pluck ears by hand, but not use a sickle.", refs: ["lev 19:9-10", "lev 23:22", "deu 24:19-21", "rut 2:2-3", "rut 2:15-16", "deu 23:25", "mat 12:1"] },
  { name: "The Sabbath year", when: "Every seventh year", t: "The land rests; what grows by itself is for the poor and the animals, and debts are released. Nehemiah's community pledges to keep it.", refs: ["exo 23:10-11", "lev 25:2-7", "deu 15:1-2", "neh 10:31"] },
];

/* ---------------- 5. daily life ---------------- */

export const LIFE: Group[] = [
  {
    id: "houses",
    title: "Houses",
    keyVerse: "deu 22:8",
    items: [
      { name: "The four-room house", t: "The Bible does not describe an ordinary house in detail, but it assumes flat roofs, an upper room, a door and a courtyard.", refs: ["2ki 4:10", "luk 22:11-12"], note: "Archaeologists call the typical Iron Age house of the hill country the \"four-room\" or pillared house: a front courtyard area divided by rows of pillars, often with stabling for animals, and a broad room across the back, with likely an upper storey for living and sleeping. Many link it with Israelite settlement, though similar houses appear elsewhere and the link is debated." },
      { name: "Flat roofs", t: "Roofs were beams covered with branches and packed earth, used for work, sleep and prayer, so the law required a parapet (\"a battlement for thy roof\"). Rahab hides the spies under flax drying on her roof; Peter prays on the housetop at noon; the friends of a paralysed man break up a roof to lower him down.", refs: ["deu 22:8", "jos 2:6", "1sa 9:25-26", "act 10:9", "mrk 2:4", "luk 5:19"] },
      { name: "Animals and guests", t: "A poor family might keep its animals in the house: the woman at Endor has \"a fat calf in the house\". At Jesus' birth there was \"no room for them in the inn\".", refs: ["1sa 28:24", "luk 2:7"], note: "The Greek word for \"inn\" (kataluma) is used for the \"guestchamber\" of the Last Supper, so some scholars (Kenneth Bailey and others) suggest a crowded family house, with the manger on the lower animal level. This is a reading, not settled." },
      { name: "Sleeping", t: "Many slept on mats or bedrolls, the family together: \"my children are with me in bed\". Jesus tells the healed man to \"take up thy bed\" and go home.", refs: ["luk 11:7", "mrk 2:11"] },
    ],
  },
  {
    id: "lamps",
    title: "Lamps and oil",
    keyVerse: "psa 119:105",
    items: [
      { name: "The clay lamp", t: "A small clay dish of olive oil with a wick, set on a stand (KJV \"candlestick\") so it gave light to the whole house. The wise virgins carried spare oil; the good wife's lamp \"goeth not out by night\".", refs: ["mat 5:15", "mat 25:3-8", "pro 31:18", "psa 119:105"], note: "Lamp styles changed over time and help archaeologists date layers: open saucer lamps with a pinched spout in the Iron Age, closed mould-made and wheel-made lamps later (the \"Herodian\" lamp of Jesus' time had a spout trimmed with a knife)." },
    ],
  },
  {
    id: "clothing",
    title: "Clothing",
    keyVerse: "exo 22:26",
    items: [
      { name: "Tunic and cloak", t: "Two main garments: an inner tunic (KJV usually \"coat\") and an outer cloak or mantle (KJV \"garment\" or \"cloke\"). \"If any man will sue thee at the law, and take away thy coat, let him have thy cloke also.\" Jesus' coat was \"without seam, woven from the top throughout\".", refs: ["mat 5:40", "jhn 19:23-24", "gen 37:3"] },
      { name: "The cloak and the pledge law", t: "A poor man's cloak was also his blanket, so if taken as a pledge it had to be returned by sunset: \"for that is his covering only... wherein shall he sleep?\"", refs: ["exo 22:26-27", "deu 24:12-13", "amo 2:8"] },
      { name: "Sandals", t: "Taken off on holy ground; a shoe handed over sealed a transaction in Ruth's day; John is not worthy to unloose the \"latchet\" of Jesus' shoes. The disciples were sent out \"shod with sandals\".", refs: ["exo 3:5", "rut 4:7-8", "luk 3:16", "mrk 6:9"] },
      { name: "Girdles", t: "A belt or sash of cloth or leather. To gird up the loins (Elijah \"girded up his loins\") was to tuck the long tunic into the belt for running or work. John and Elijah wore leather girdles.", refs: ["1ki 18:46", "2ki 1:8", "mat 3:4", "luk 12:35"] },
      { name: "Tassels (fringes)", t: "Israelites were to put \"fringes in the borders of their garments\" with a blue thread, to remember the commandments. The woman who was healed touched \"the hem of his garment\"; Jesus criticises those who \"enlarge the borders of their garments\".", refs: ["num 15:38-39", "deu 22:12", "mat 9:20", "mat 23:5"], note: "The Greek for \"hem\" (kraspedon) is the word the Greek Old Testament uses for these tassels, so many think she touched one of them. Jewish tzitzit today continue the command." },
      { name: "Sackcloth", t: "Coarse goat-hair or rough cloth worn in mourning and repentance, often with ashes: Jacob for Joseph, Nineveh at Jonah's word, Mordecai at the decree.", refs: ["gen 37:34", "est 4:1", "jon 3:5-6"] },
      { name: "Mixed cloth", t: "Wool and linen were not to be woven together.", refs: ["deu 22:11"] },
    ],
  },
  {
    id: "water",
    title: "Water",
    keyVerse: "jer 2:13",
    items: [
      { name: "Wells", t: "Wells were meeting places, often at evening, \"the time that women go out to draw water\": Rebekah, Rachel and Moses' wife were all met at wells. Wells were dug and fought over, and Jacob's well is \"deep\".", refs: ["gen 24:11", "gen 29:2-10", "exo 2:15-17", "gen 26:18-22", "jhn 4:6-11"] },
      { name: "Cisterns", t: "Pits cut in rock and plastered to store winter rain. Joseph is thrown into an empty one; Jeremiah is let down into one with mud at the bottom; God's people forsook the fountain for \"broken cisterns, that can hold no water\".", refs: ["gen 37:24", "jer 38:6", "jer 2:13"], note: "Lime plaster for watertight cisterns spread in the Iron Age and helped hill-country villages live away from springs (an older theory, now seen as one factor among several)." },
      { name: "Springs and tunnels", t: "Hezekiah \"made a pool, and a conduit, and brought water into the city\". The blind man washes in the pool of Siloam.", refs: ["2ki 20:20", "2ch 32:30", "jhn 9:7"], note: "Hezekiah's tunnel in Jerusalem, about 530 m long, carries the Gihon spring to the Siloam pool; an inscription found inside in 1880 describes the two teams of diggers meeting. Most scholars date it to Hezekiah's time, around 700 BCE." },
    ],
  },
  {
    id: "travel",
    title: "Travel",
    keyVerse: "luk 24:13",
    items: [
      { name: "On foot", t: "Most people walked. Emmaus was \"threescore furlongs\" from Jerusalem, about 11 km. Mary and Joseph went from Nazareth to Bethlehem, roughly 110 to 150 km depending on the route.", refs: ["luk 24:13", "luk 2:4"], note: "A walker on rough roads might cover about 25 to 30 km a day (estimates vary). For straight-line distances between places, open Time and place and choose How far." },
      { name: "Donkeys and camels", t: "The donkey was the everyday animal for riding and loads, and the mount of a king coming in peace. Camels carried long-distance trade: the Ishmaelites going down to Egypt with spices.", refs: ["num 22:21", "1sa 25:20", "mat 21:2-7", "zec 9:9", "gen 24:10", "gen 37:25"], note: "When camels were first domesticated in the Levant is debated; some studies date their wide use there to around the 10th century BCE, later than the patriarch stories are usually set." },
      { name: "Roads", t: "\"The king's high way\" through Edom; the steep, robber-haunted road from Jerusalem down to Jericho; the desert road to Gaza.", refs: ["num 20:17", "luk 10:30", "act 8:26"], note: "The paved Roman road network in Judea was largely built after Jesus' time, mostly from the late first and second centuries CE; earlier roads were mostly beaten tracks." },
    ],
  },
  {
    id: "trades",
    title: "Work and trades",
    keyVerse: "act 18:3",
    items: [
      { name: "Shepherds", t: "Leading the flock, knowing each by name, guarding against lions and bears, keeping watch by night.", refs: ["psa 23:1-4", "1sa 17:34-35", "luk 2:8", "jhn 10:3-4", "amo 1:1"] },
      { name: "Farmers", t: "Most people farmed, or worked land for others as hired labourers paid by the day.", refs: ["mat 20:1-2", "deu 24:14-15"] },
      { name: "Fishermen", t: "Working with partners and hired men, mending and washing nets, fishing at night.", refs: ["mrk 1:16-20", "luk 5:2-7", "jhn 21:3"], note: "A first-century fishing boat recovered from the Sea of Galilee mud in 1986 (about 8 m long) shows the kind of boat used, though nothing ties it to any named person." },
      { name: "Carpenters (tekton)", t: "\"Is not this the carpenter?\" (Mark); \"the carpenter's son\" (Matthew).", refs: ["mrk 6:3", "mat 13:55"], note: "Tekton means a builder or craftsman, usually in wood but sometimes stone or metal. It is often suggested that Joseph and Jesus may have worked at Sepphoris, a city being rebuilt near Nazareth; there is no direct evidence." },
      { name: "Tentmakers", t: "Paul worked \"by their occupation\" as a tentmaker with Aquila and Priscilla, to support himself.", refs: ["act 18:3", "act 20:34"], note: "The Greek skenopoios may mean a maker of leather tents, or more broadly a leatherworker; scholars differ." },
      { name: "Potters", t: "Jeremiah watches the potter rework marred clay on the wheel; Paul uses the image too.", refs: ["jer 18:2-6", "rom 9:21"] },
      { name: "Smiths", t: "In Saul's day the Philistines kept a monopoly: \"there was no smith found throughout all the land of Israel\". The silversmith Demetrius made shrines of Diana at Ephesus.", refs: ["1sa 13:19-21", "isa 44:12", "act 19:24"] },
      { name: "Tax collectors", t: "Publicans collected tolls and taxes, often for a contractor, and were despised as collaborators and cheats. Matthew and Zacchaeus were among them.", refs: ["mat 9:9-11", "luk 3:12-13", "luk 19:2-8"] },
      { name: "And others", t: "Simon the tanner, Lydia the seller of purple, Luke the physician, the fuller who whitens cloth.", refs: ["act 9:43", "act 16:14", "col 4:14", "mrk 9:3"] },
    ],
  },
  {
    id: "family",
    title: "Family and marriage",
    keyVerse: "deu 25:5",
    items: [
      { name: "Betrothal", t: "A binding agreement before the wedding: a betrothed woman was already called a wife, which is why Joseph, finding Mary with child, thought of putting her away privately.", refs: ["deu 20:7", "deu 22:23-24", "mat 1:18-19"] },
      { name: "Bride-price and dowry", t: "The groom gave a gift to the bride's family (the mohar; KJV \"dowry\"): Shechem offers any \"dowry and gift\", Jacob works seven years for Rachel, Saul asks David for a hundred Philistine foreskins. A father could also give his daughter a gift: Caleb gives Achsah springs of water.", refs: ["gen 34:12", "exo 22:16-17", "gen 29:18-20", "1sa 18:25", "jos 15:18-19"] },
      { name: "The wedding", t: "The bridegroom came for the bride, often at night with lamps; there was a feast of up to a week.", refs: ["psa 19:5", "mat 25:6", "gen 29:27", "jdg 14:12"] },
      { name: "The levirate", t: "If a man died without a son, his brother married the widow so the dead man's name would not be \"put out of Israel\"; a brother who refused was shamed with a removed sandal. Tamar's story, Ruth and Boaz (a wider kinsman), and the Sadducees' question all turn on it.", refs: ["deu 25:5-10", "gen 38:8", "rut 4:5-10", "mat 22:24"] },
    ],
  },
  {
    id: "burial",
    title: "Death and burial",
    keyVerse: "jhn 19:40",
    items: [
      { name: "Mourning", t: "Tearing clothes, sackcloth, dust on the head, fasting, and seven days of mourning. Professional mourning women and flute players were hired.", refs: ["gen 37:34", "gen 50:10", "2sa 1:11-12", "jer 9:17-18", "mat 9:23"], note: "Jewish practice still keeps seven days of mourning (shiva)." },
      { name: "Burial", t: "Burial was quick, usually the same day. Bodies were wrapped with spices, \"as the manner of the Jews is to bury\". Abraham buys the cave of Machpelah; to die is to be \"gathered to his people\" or to sleep \"with his fathers\". Touching a dead body made a person unclean for seven days, so tombs were whitewashed to be seen.", refs: ["gen 23:17-20", "gen 25:8", "1ki 2:10", "jhn 19:39-40", "num 19:11", "mat 23:27"] },
      { name: "Tombs", t: "Jesus is laid in a new tomb hewn from rock, closed with a great stone rolled to the door. Lazarus comes out \"bound hand and foot with graveclothes\".", refs: ["mat 27:59-60", "mrk 16:3-4", "jhn 11:38-44"], note: "Archaeologists find family tombs cut into rock with benches or niches (Hebrew kokhim). Most tombs of Jesus' time were closed with square stones; round rolling stones are known but rare, mostly from wealthy tombs." },
      { name: "Ossuaries", t: "Not mentioned in the Bible.", note: "Around 20 BCE to 70 CE many families, mainly in and around Jerusalem, gathered the bones about a year after death into a limestone box (ossuary), often inscribed with the name. One found in 1990 reads \"Joseph son of Caiaphas\" and is widely, though not universally, linked with the high priest of the Gospels." },
    ],
  },
  {
    id: "time",
    title: "Time",
    keyVerse: "jhn 11:9",
    items: [
      { name: "The day", t: "In later practice the day began at sunset, read from \"the evening and the morning were the first day\"; \"from even unto even\".", refs: ["gen 1:5", "lev 23:32"] },
      { name: "Hours of the day", t: "Daylight was divided into twelve hours from about sunrise, so the length of an hour changed with the season. The third hour is mid-morning, the sixth is noon, the ninth mid-afternoon, the hour of prayer.", refs: ["jhn 11:9", "mat 20:3-6", "mrk 15:25", "mrk 15:33-34", "act 3:1", "act 10:9"] },
      { name: "Watches of the night", t: "The Old Testament has three watches (the beginning, the middle and the morning watch). The Gospels use the Roman four: \"at even, or at midnight, or at the cockcrowing, or in the morning\"; Jesus walks on the water in the fourth watch.", refs: ["lam 2:19", "jdg 7:19", "exo 14:24", "mrk 13:35", "mat 14:25"] },
    ],
  },
];

/* ---------------- 6. money, weights and measures ---------------- */

export const MONEY: Group[] = [
  {
    id: "weights",
    title: "Weights of silver",
    intro: "Before coins, silver was weighed. The shekel was a weight first, then later a coin.",
    keyVerse: "gen 23:16",
    items: [
      { name: "Weighed, not counted", t: "Abraham weighs out \"four hundred shekels of silver, current money with the merchant\". Joseph is sold for \"twenty pieces of silver\"; thirty shekels is the price of a slave, the price Zechariah is paid and Judas takes.", refs: ["gen 23:15-16", "gen 37:28", "exo 21:32", "zec 11:12", "mat 26:15"], note: "Hoards of cut silver pieces (hacksilber) show silver used by weight. Coins came into use in the region only in the Persian period, around the 5th century BCE; the \"drams\" of Ezra are usually taken as Persian gold darics." },
      { name: "Gerah, bekah, shekel, mina, talent", t: "\"A shekel is twenty gerahs\"; a bekah is half a shekel; Ezekiel's maneh (mina) is 20 + 25 + 15 = 60 shekels. The census silver in Exodus 38 works out at 3,000 shekels to the talent.", refs: ["exo 30:13", "exo 38:25-26", "ezk 45:12", "gen 24:22"], note: "Inscribed stone weights from Judah suggest a shekel of about 11.3 to 11.5 g, so roughly: gerah 0.6 g, bekah 6 g, mina 0.5 to 0.7 kg, talent about 34 kg. Standards varied by period and place (there was a heavier royal standard and a sanctuary shekel), so all of these are approximate." },
    ],
  },
  {
    id: "coins",
    title: "Coins in the New Testament",
    keyVerse: "mat 20:2",
    items: [
      { name: "The denarius (\"penny\")", t: "A Roman silver coin, the KJV's \"penny\". The labourers agree \"for a penny a day\", so it was a day's wage. Jesus asks for \"the tribute money\" and is shown a penny with Caesar's image.", refs: ["mat 20:2", "mat 22:19-21", "mrk 6:37", "jhn 12:5", "rev 6:6"], note: "In 1611 an English penny was already well below a day's pay, so \"penny\" undersells the coin; modern translations keep \"denarius\". Its silver content fell over the first centuries CE." },
      { name: "The drachma", t: "A Greek silver coin worth about a denarius: the woman's \"ten pieces of silver\" and the one she lost.", refs: ["luk 15:8-9"] },
      { name: "The didrachma (half-shekel temple tax)", t: "Collectors ask Peter whether his master pays \"tribute\": the Greek is didrachma, the two-drachma coin for the yearly half-shekel temple tax of Exodus 30.", refs: ["mat 17:24", "exo 30:13-15"], note: "The Mishnah says the temple tax was paid in Tyrian coin, and Tyrian shekels (with the god Melqart on them) were used for it, which helps explain the money changers in the Temple courts." },
      { name: "The stater", t: "The coin in the fish's mouth (KJV \"a piece of money\") is a stater, a four-drachma coin: tax for Jesus and Peter both.", refs: ["mat 17:27"] },
      { name: "Mites and farthings", t: "The widow throws in \"two mites, which make a farthing\": the mite is the lepton, the smallest bronze coin, and the farthing here is the Roman quadrans. Sparrows sold \"for a farthing\" use a different coin, the assarion.", refs: ["mrk 12:42", "luk 21:2", "luk 12:59", "mat 10:29", "luk 12:6"], note: "Many small bronze coins of the Jewish kings and Roman governors of Judea (the prutah) are found; most scholars identify the lepton with one of these." },
      { name: "The mina and the talent", t: "The \"pound\" of Luke's parable is a mina, about 100 denarii; the talent was a weight of silver worth about 6,000 denarii, some fifteen to twenty years of a labourer's pay.", refs: ["luk 19:13", "mat 25:15", "mat 18:24"] },
      { name: "The money changers", t: "Jesus overturns the tables of the money changers in the Temple courts.", refs: ["mat 21:12", "jhn 2:14-15"] },
    ],
  },
  {
    id: "measures",
    title: "Measures",
    keyVerse: "act 1:12",
    items: [
      { name: "Dry and liquid", t: "\"An omer is the tenth part of an ephah\"; the ephah (dry) and the bath (liquid) are the same size, a tenth of a homer. The woman hides leaven in \"three measures of meal\" (seahs, a third of an ephah each). The water pots at Cana held \"two or three firkins apiece\".", refs: ["exo 16:36", "ezk 45:11", "mat 13:33", "jhn 2:6", "exo 29:40", "lev 14:10", "2ki 6:25"] },
      { name: "Length", t: "The cubit (elbow to fingertip), the span (half a cubit), the handbreadth. Goliath is \"six cubits and a span\". The furlong (stadion) and the Roman mile of \"go with him twain\".", refs: ["gen 6:15", "deu 3:11", "1sa 17:4", "exo 25:25", "jhn 11:18", "mat 5:41", "act 27:28"] },
      { name: "A sabbath day's journey", t: "The Mount of Olives is \"a sabbath day's journey\" from Jerusalem.", refs: ["act 1:12", "jos 3:4", "exo 16:29"], note: "Rabbinic tradition set it at 2,000 cubits (roughly 0.9 to 1.1 km), linking it with the 2,000 cubits between the ark and the people in Joshua 3:4." },
    ],
  },
];

/** The conversion table. Every figure is approximate; standards varied over time and between regions. */
export type Unit = { unit: string; kind: string; equals: string; approx: string; ref: Ref };
export const TABLE: Unit[] = [
  { unit: "Gerah", kind: "Weight", equals: "1/20 shekel", approx: "about 0.6 g", ref: "exo 30:13" },
  { unit: "Bekah", kind: "Weight", equals: "1/2 shekel", approx: "about 6 g", ref: "exo 38:26" },
  { unit: "Shekel", kind: "Weight", equals: "20 gerahs", approx: "about 11.4 g", ref: "exo 30:13" },
  { unit: "Mina (maneh, \"pound\")", kind: "Weight", equals: "50 or 60 shekels", approx: "about 0.6 kg", ref: "ezk 45:12" },
  { unit: "Talent", kind: "Weight", equals: "3,000 shekels (60 minas)", approx: "about 34 kg", ref: "exo 38:25-26" },
  { unit: "Lepton (\"mite\")", kind: "Coin, bronze", equals: "1/2 quadrans", approx: "a few minutes' work", ref: "mrk 12:42" },
  { unit: "Quadrans (\"farthing\")", kind: "Coin, bronze", equals: "1/64 denarius", approx: "a very small sum", ref: "mrk 12:42" },
  { unit: "Assarion (\"farthing\")", kind: "Coin, bronze", equals: "1/16 denarius", approx: "price of two sparrows", ref: "mat 10:29" },
  { unit: "Denarius (\"penny\")", kind: "Coin, silver", equals: "about 1 drachma", approx: "a labourer's day wage", ref: "mat 20:2" },
  { unit: "Didrachma", kind: "Coin, silver", equals: "2 drachmas (half shekel)", approx: "two days' wages; the temple tax", ref: "mat 17:24" },
  { unit: "Stater (tetradrachm)", kind: "Coin, silver", equals: "4 drachmas (a shekel)", approx: "four days' wages", ref: "mat 17:27" },
  { unit: "Mina (\"pound\", NT)", kind: "Money", equals: "about 100 denarii", approx: "about 100 days' wages", ref: "luk 19:13" },
  { unit: "Talent (NT)", kind: "Money", equals: "about 6,000 denarii", approx: "15 to 20 years' wages", ref: "mat 25:15" },
  { unit: "Log", kind: "Liquid", equals: "1/12 hin", approx: "about 0.3 L", ref: "lev 14:10" },
  { unit: "Hin", kind: "Liquid", equals: "1/6 bath", approx: "about 3.7 L", ref: "exo 29:40" },
  { unit: "Bath", kind: "Liquid", equals: "same as an ephah", approx: "about 22 L", ref: "ezk 45:11" },
  { unit: "Firkin (metretes)", kind: "Liquid", equals: "Greek measure", approx: "about 39 L", ref: "jhn 2:6" },
  { unit: "Cab", kind: "Dry", equals: "1/18 ephah", approx: "about 1.2 L", ref: "2ki 6:25" },
  { unit: "Omer", kind: "Dry", equals: "1/10 ephah", approx: "about 2.2 L", ref: "exo 16:36" },
  { unit: "Seah (\"measure\")", kind: "Dry", equals: "1/3 ephah", approx: "about 7.3 L", ref: "mat 13:33" },
  { unit: "Ephah", kind: "Dry", equals: "10 omers", approx: "about 22 L", ref: "exo 16:36" },
  { unit: "Homer", kind: "Dry", equals: "10 ephahs", approx: "about 220 L", ref: "ezk 45:11" },
  { unit: "Handbreadth", kind: "Length", equals: "1/6 cubit", approx: "about 7.5 cm", ref: "exo 25:25" },
  { unit: "Span", kind: "Length", equals: "1/2 cubit", approx: "about 22 cm", ref: "1sa 17:4" },
  { unit: "Cubit", kind: "Length", equals: "6 handbreadths", approx: "about 45 cm (a longer royal cubit about 52 cm)", ref: "gen 6:15" },
  { unit: "Fathom", kind: "Length", equals: "4 cubits (arm span)", approx: "about 1.8 m", ref: "act 27:28" },
  { unit: "Furlong (stadion)", kind: "Length", equals: "1/8 Roman mile", approx: "about 185 m", ref: "luk 24:13" },
  { unit: "Roman mile", kind: "Length", equals: "1,000 paces", approx: "about 1.48 km", ref: "mat 5:41" },
  { unit: "Sabbath day's journey", kind: "Distance", equals: "2,000 cubits (rabbinic)", approx: "about 0.9 to 1.1 km", ref: "act 1:12" },
];

/* ---------------- 7. a day in the life ---------------- */

export const DAY: { time: string; t: string; refs?: Ref[] }[] = [
  { time: "Before dawn", t: "The women of the house are up first, grinding the day's grain between two stones, the sound every village knew. Dough is set aside with a piece of yesterday's leaven.", refs: ["pro 31:15", "mat 24:41", "mat 13:33", "jer 25:10"] },
  { time: "Sunrise (about the first hour)", t: "A pious man recites the Shema, \"when thou risest up\". Bread is baked on hot stones or in a small clay oven in the courtyard and eaten with olive oil or salt. The animals are let out of the lower room.", refs: ["deu 6:4-7"] },
  { time: "Morning", t: "The men and older boys go to the fields, the vineyard, or down to the boats. A day labourer waits in the marketplace to be hired. Younger children mind the goats. Someone carries jars to the spring or well.", refs: ["mat 20:1-3", "gen 24:11"] },
  { time: "Midday (the sixth hour)", t: "The heat of the day. Workers eat a simple meal in the shade: bread, olives, a little cheese or curds, dried figs, perhaps salted fish near the lake, water or watered wine. Work slows.", refs: ["gen 18:1", "rut 2:14", "jhn 4:6"] },
  { time: "Afternoon", t: "Back to work until the light goes. In the house there is spinning and weaving, mending, carrying water, gathering fuel. In Jerusalem the ninth hour is the hour of prayer at the Temple.", refs: ["pro 31:13", "pro 31:19", "act 3:1"] },
  { time: "Evening", t: "The workers are paid at the end of the day, as the law required. The family eats its main meal together: bread with a pot of lentils or vegetables, meat only on a feast day. The lamp is lit and set on its stand.", refs: ["deu 24:15", "mat 20:8", "mat 5:15"] },
  { time: "Night", t: "The door is shut and the family sleeps together on mats; the lamp may be kept burning. On Friday evening the Sabbath begins at sunset and no work is done until the next evening.", refs: ["luk 11:7", "pro 31:18", "lev 23:32"] },
];

export const DAY_NOTE =
  "A reconstruction, not a quotation: a typical day in a first-century Galilean village pieced together from the Bible, later Jewish writings and archaeology (houses, ovens, mills and lamps found at sites like Nazareth, Capernaum and Magdala). Real days varied with the family, the season and wealth.";

/* ---------------- questions ---------------- */

export const QUESTIONS: string[] = [
  "Bread, wine and oil were ordinary food. What does it say that so many of the Bible's holiest moments (the showbread, the Last Supper, anointing) use the most ordinary things?",
  "The gleaning laws built care for the poor into the way a field was harvested. What would a modern \"edge of the field\" look like?",
  "Abraham ran to serve three strangers before he knew who they were. What made hospitality so serious in a world of walkers and deserts?",
  "Leviticus gives holiness as the reason for the food laws. How do Jewish and Christian readers each take that reason today?",
  "Read Mark 7:18-19 in the KJV and in a modern translation. What changes, and why do translators differ?",
  "The poor man's cloak had to be returned by sunset because it was his blanket. What does that law show about how God sees the poor?",
  "Jesus' parables are full of farming, fishing, lamps, coins and wedding feasts. Which everyday detail in a parable means more to you now?",
  "Early rain, latter rain, barley, wheat, grapes, olives: how does knowing the farming year change the way you read the feasts?",
];
