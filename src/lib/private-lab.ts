/**
 * The private lab (my brother, Nov 28): "my little hidden lab vs the public lab", at an address nobody guesses, never
 * indexed, linked from nowhere public, and opened only on a device that keeps a valid Founder badge
 * (src/components/founder-gate.tsx). The repo is public, so "hidden" means obscurity plus that gate.
 *
 * The address lives only here: the route is src/app/[lab]/ and builds just this one segment (generateStaticParams,
 * dynamicParams = false), so changing this string moves the whole lab. Nothing else needs renaming.
 */
export const PRIVATE_LAB_SEGMENT = "lab-2bvjqjqxkt0k";
export const PRIVATE_LAB_PATH = `/${PRIVATE_LAB_SEGMENT}`;
export const GARLAND_PATH = `${PRIVATE_LAB_PATH}/garland`;
export const KINGDOMS_PATH = `${PRIVATE_LAB_PATH}/kingdoms`;
export const COVENANTS_PATH = `${PRIVATE_LAB_PATH}/covenants`;
export const MUSIC_PATH = `${PRIVATE_LAB_PATH}/music`;
export const SIN_PATH = `${PRIVATE_LAB_PATH}/sin`;
export const CHARACTERS_PATH = `${PRIVATE_LAB_PATH}/characters`;
export const VISIONS_PATH = `${PRIVATE_LAB_PATH}/visions`;
export const FEASTS_PATH = `${PRIVATE_LAB_PATH}/feasts`;
export const TEMPLES_PATH = `${PRIVATE_LAB_PATH}/temples`;
export const NAMES_PATH = `${PRIVATE_LAB_PATH}/names`;
export const GENEALOGIES_PATH = `${PRIVATE_LAB_PATH}/genealogies`;
export const WOMEN_PATH = `${PRIVATE_LAB_PATH}/women`;
export const PARABLES_PATH = `${PRIVATE_LAB_PATH}/parables`;
export const ANGELS_PATH = `${PRIVATE_LAB_PATH}/angels`;
export const MIRACLES_PATH = `${PRIVATE_LAB_PATH}/miracles`;
export const NUMBERS_PATH = `${PRIVATE_LAB_PATH}/numbers`;
export const DAILY_LIFE_PATH = `${PRIVATE_LAB_PATH}/daily-life`;
export const BATTLES_PATH = `${PRIVATE_LAB_PATH}/battles`;

/** The private lab's pages (its index lists them). */
export const PRIVATE_PAGES = [
  { href: GARLAND_PATH, title: "Garland", note: "A garland you dress with your XP: leaves, flowers, ribbons and the verses you love. Levels unlock more." },
  { href: COVENANTS_PATH, title: "Covenants", note: "Every covenant from the garden to the new covenant: promises, signs, ceremonies, the key words, and how Jewish, Christian and Muslim readers see them." },
  { href: MUSIC_PATH, title: "Music in the Bible", note: "The instruments, the singers and players, a timeline, the Psalms as music, what music did, and how the songs kept being sung." },
  { href: KINGDOMS_PATH, title: "Rise and fall of kingdoms", note: "Egypt to Rome: when each kingdom rose and fell, how far it reached, what it invented, its part in the Bible, and what archaeology has found." },
  { href: SIN_PATH, title: "Sin", note: "The words for sin, sins by act and by person, laws and penalties, covenant curses, atonement and repentance, and how Jewish, Christian and Muslim traditions read it." },
  { href: VISIONS_PATH, title: "Visions, dreams and prophecy", note: "Every major dream and vision with who saw it and what it meant, a chart of who saw what and when, the prophets and their times, how prophecy worked, and prophecy and fulfilment read side by side by Jewish and Christian traditions." },
  { href: CHARACTERS_PATH, title: "Character profiles", note: "One hundred people of the Bible: what their names are often taken to mean, family, key moments with verses, places, and how Jewish, Christian and Muslim traditions remember them." },
  { href: FEASTS_PATH, title: "Feasts and the sacred calendar", note: "The lunar-solar year and its months, a calendar wheel, the Sabbath and the feasts of Leviticus 23, the later feasts, sabbath years and the Jubilee, Jesus at the feasts in John, and how Jews and Christians keep them today." },
  { href: TEMPLES_PATH, title: "Tabernacle and Temples", note: "A tappable walk through the Tabernacle and Solomon's Temple with every measurement, the camp of the tribes, the Tabernacle's journey, the Second Temple from Zerubbabel to Herod and 70 CE, the high priest's garments, and how Jews and Christians carried on." },
  { href: NAMES_PATH, title: "Names of God", note: "Every name of God on one screen: Hebrew, Aramaic, Greek and the Latin Vulgate, the YHWH compounds, Messiah and Spirit, the Qur'an's names in Arabic, and brief entries from other faiths, each with meaning, first appearance, counts and quotes. A timeline with approximate years from Genesis to Revelation, and a comprehensive view to filter by tradition, search and sort." },
  { href: GENEALOGIES_PATH, title: "Genealogies", note: "Adam to Noah and Shem to Abram with every age, the Table of Nations on the map, the twelve tribes and their land, David's line, the kings and priests, Matthew's and Luke's lists of Jesus' ancestors side by side, and the rolls of the returning exiles." },
  { href: WOMEN_PATH, title: "Women of the Bible", note: "Ninety women from Eve to Phoebe, named and unnamed: their stories from the text, firsts and onlys, a timeline, the women in Jesus' genealogy, women who spoke for God, at the cross and the tomb and in the early church, and the debated passages read side by side." },
  { href: PARABLES_PATH, title: "Parables and teaching stories", note: "All of Jesus' parables sorted by theme, with the Gospel parallels, who heard them, the explanation the text gives and a key verse; Jotham's trees, Nathan's ewe lamb and the other Old Testament parables and fables; why Jesus taught in parables, and how they have been read." },
  { href: ANGELS_PATH, title: "Angels and spiritual beings", note: "What the text says about angels, cherubim, seraphim and the living creatures, the angel of the LORD, Michael and Gabriel, every appearance in a table, the satan and Satan from Job to Revelation, demons and the exorcisms, art versus the text, and how Jewish, Christian and Muslim traditions read them." },
  { href: MIRACLES_PATH, title: "Miracles", note: "Every miracle story from the flood to Malta by type (healing, casting out spirits, nature, provision, raising the dead, judgment, signs), who did it, who it was for and where, on the map; the three clusters, the Gospel parallels, John's seven signs, the Hebrew and Greek words, signs refused and false signs, and how Jewish, Christian, Muslim and modern readers see them." },
  { href: DAILY_LIFE_PATH, title: "Food and daily life", note: "Bread, wine and oil, the seven species, meat, fish, honey, locusts and manna; the food laws and how Jewish, Christian and Muslim traditions keep them; meals and hospitality; the farming year; houses, clothes, water, travel, trades, marriage and burial; money and measures with a conversion table; and a day in a Galilean village." },
  { href: NUMBERS_PATH, title: "Numbers and symbols", note: "One to a thousand: where each number appears, how often in the KJV, and what readers have seen in it; the sevens of Genesis and Revelation, forty days, three days and twelve; 153 and 666 with their proposed explanations; colours, animals, oil, salt, bread and other symbols; the Hebrew and Greek number words; how numbers were written; and a caution on numerology." },
  { href: BATTLES_PATH, title: "Weapons, war and battles", note: "Battles and sieges from Abram's rescue of Lot to Masada on a map and a timeline, with dates, sides, the text's account and what archaeology has found; who fought whom; slings, bows, swords, chariots, siege ramps and walls; the armies of Egypt to Rome; the laws of war, the hard texts of herem read soberly, swords into plowshares, and how Jewish, Christian and Muslim traditions think about war." },
];
