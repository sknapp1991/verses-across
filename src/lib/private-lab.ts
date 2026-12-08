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
export const ART_PATH = `${PRIVATE_LAB_PATH}/art`;
export const SACRED_MUSIC_PATH = `${PRIVATE_LAB_PATH}/sacred-music`;
export const LEARNING_PATH = `${PRIVATE_LAB_PATH}/learning`;
/** People profiles (hub b81ba4ff): the index here, each profile at PEOPLE_PATH/<slug> (src/lib/people.ts personSlug). */
export const PEOPLE_PATH = `${PRIVATE_LAB_PATH}/people`;
/** Today (hub fc612d6f): everything due today in one place (study paths, reading plans, learning paths, lists). */
export const TODAY_PATH = `${PRIVATE_LAB_PATH}/today`;
/** Councils and creeds (hub 0d34b9d7): from the Jerusalem council to today's joint declarations. */
export const COUNCILS_PATH = `${PRIVATE_LAB_PATH}/councils`;
/** Sacred trees (hub 2eb87843): trees across religions, by theme. */
export const TREES_PATH = `${PRIVATE_LAB_PATH}/trees`;

/**
 * Ready, graduating later (my brother, Dec 2): study tools that left the public Study lab for the private one, whole and
 * at their same top-level addresses, each page wrapped in the Founder gate (src/app/<route>/page.tsx). Graduating = take
 * the gate off the page and move its entry back to src/lib/study-lab.ts PUBLIC_LAB_PAGES; no address changes. Listed
 * in their own section of the private lab's index (not in the picture views, which place PRIVATE_PAGES only).
 * `gate` is the page's name in founder-gate.tsx.
 */
export const GRADUATING_PAGES = [
  { href: "/translation-lab", gate: "translation-lab", title: "Translation lab", note: "One verse in many translations, the differences highlighted, and the original word by word." },
  { href: "/learn-alphabets", gate: "learn-alphabets", title: "Learn the alphabets", note: "Hebrew, Greek and Arabic letters in short lessons, ending with reading a first verse yourself." },
  { href: "/memorize", gate: "memorize", title: "Memorize", note: "Learn verses by heart with gentle repetition, first-letter hints and, if you like, the original language." },
  { href: "/slow-reading", gate: "slow-reading", title: "Slow reading", note: "One short passage, read slowly several times, with quiet prompts and a private journal." },
  { href: "/literary-shape", gate: "literary-shape", title: "Literary shape", note: "The hidden structure of passages: acrostics, parallel lines and mirrored stories." },
  { href: "/commentary", gate: "commentary", title: "Classic commentary", note: "Matthew Henry's notes beside the text, chapter by chapter." },
] as const;
export type GraduatingPage = (typeof GRADUATING_PAGES)[number]["gate"];

/**
 * Each private page's release status (docs/pop-culture-roadmap.md "Pending releases"; my brother can reorder any
 * time). Kept here so the index shows every pending release with its status in one place.
 */
const PRIVATE_STATUS: Record<string, string> = {
  [CHARACTERS_PATH]: "Refining: graduates Jan 5",
  [KINGDOMS_PATH]: "Queued: Feb 2",
  [FEASTS_PATH]: "Queued: Mar 2",
  [TEMPLES_PATH]: "Queued: Apr 6",
  [MIRACLES_PATH]: "Queued: May 4",
  [PARABLES_PATH]: "Queued: Jun 1",
  [COVENANTS_PATH]: "Queued: Jul 6",
  [NAMES_PATH]: "Queued: Aug 3",
  [WOMEN_PATH]: "Queued: Sep 7",
  [VISIONS_PATH]: "Queued: Oct 5",
  [MUSIC_PATH]: "Queued: Nov 2",
  [DAILY_LIFE_PATH]: "Queued: Dec 6",
  [GENEALOGIES_PATH]: "Queued: 2028",
  [ANGELS_PATH]: "Queued: 2028",
  [NUMBERS_PATH]: "Queued: 2028",
  [BATTLES_PATH]: "Queued: 2028",
  [SIN_PATH]: "Queued: 2028",
  [GARLAND_PATH]: "Launches on its own (the game)",
  [ART_PATH]: "New: first version (Dec 6)",
  [SACRED_MUSIC_PATH]: "New: first version (Dec 6)",
  [LEARNING_PATH]: "New: first version (Dec 6)",
  [PEOPLE_PATH]: "New: first version (Dec 6)",
  [TODAY_PATH]: "New: first version (Dec 7)",
  [COUNCILS_PATH]: "New: first version (Dec 8)",
  [TREES_PATH]: "New: first version (Dec 8)",
};
export const READY_STATUS = "Ready, graduating later";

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
  { href: ART_PATH, title: "Sacred art across the ages", note: "About fifty works from the catacombs to 1900, Jewish, Christian, Islamic, Hindu, Buddhist, Sikh, Daoist and Shinto: the story each tells with a link to the text, things to look for, an era strip and tradition filters, a zoomable viewer, the same story by many hands, and a guided walk through time." },
  { href: SACRED_MUSIC_PATH, title: "Sacred music across the ages", note: "A grand staff where each tradition is a line or space and each chant, hymn or form is a note you tap: Vedic chant to gospel, Temple psalms to Bach, Qur'anic recitation, Sufi, Sikh, Buddhist and Shinto music, joined by lines of influence, with scales drawn on a staff and open recordings to play." },
  { href: LEARNING_PATH, title: "My learning paths", note: "Personal learning paths: languages, music, history, skills. Pick paths and a pace; this week's tasks as a focus card, a short Today list, notes for each week, streaks and badges, and room to add your own." },
  { href: PEOPLE_PATH, title: "People in the articles", note: "Profiles of the people the articles name: who they were, a short summary, the articles that mention them, and their works in the library." },
  { href: COUNCILS_PATH, title: "Councils and creeds", note: "A timeline from the Jerusalem council of Acts 15 through Nicaea, Chalcedon, Trent and both Vatican councils to the joint declarations of today, with the creeds and confessions: when and where, who called each, the question and the outcome in plain words, and which churches receive it, filtered by era and tradition." },
  { href: TREES_PATH, title: "Sacred trees", note: "Trees across religions by theme: Yggdrasil and the upside-down ashvattha, Eden's two trees, the Bodhi tree, the cross as a tree, the lote-tree and the blessed olive of the Qur'an, the Tree of Peace, shrine trees and groves, and trees in parables, each with its passage, its art and ritual, and its meaning." },
  { href: TODAY_PATH, title: "Today", note: "Everything due today in one place: today's day of each study path, today's reading of each plan, your learning tasks, and the Study later list, each with a tick or a link. All done for today shows when it's all ticked." },
];

/**
 * Pending releases (my brother, Dec 2: "anything that isn't public, we can move over to the separated hidden study lab,
 * so that way I can see all other pending future releases on the back end"): every page not yet public, in one list
 * with its status. The six ready study tools first, then the private pages in release order.
 */
export type PendingRelease = { href: string; title: string; note: string; status: string };
const ORDER = Object.keys(PRIVATE_STATUS);
const releaseOrder = (href: string) => (ORDER.indexOf(href) < 0 ? ORDER.length : ORDER.indexOf(href));
export const PENDING_RELEASES: PendingRelease[] = [
  ...GRADUATING_PAGES.map((p) => ({ href: p.href, title: p.title, note: p.note, status: READY_STATUS })),
  ...PRIVATE_PAGES.map((p) => ({ ...p, status: PRIVATE_STATUS[p.href] ?? "In the private lab" })).sort((a, b) => releaseOrder(a.href) - releaseOrder(b.href)),
];
