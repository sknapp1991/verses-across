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

/** The private lab's pages (its index lists them). */
export const PRIVATE_PAGES = [
  { href: GARLAND_PATH, title: "Garland", note: "A garland you dress with your XP: leaves, flowers, ribbons and the verses you love. Levels unlock more." },
  { href: COVENANTS_PATH, title: "Covenants", note: "Every covenant from the garden to the new covenant: promises, signs, ceremonies, the key words, and how Jewish, Christian and Muslim readers see them." },
  { href: MUSIC_PATH, title: "Music in the Bible", note: "The instruments, the singers and players, a timeline, the Psalms as music, what music did, and how the songs kept being sung." },
  { href: KINGDOMS_PATH, title: "Rise and fall of kingdoms", note: "Egypt to Rome: when each kingdom rose and fell, how far it reached, what it invented, its part in the Bible, and what archaeology has found." },
  { href: SIN_PATH, title: "Sin", note: "The words for sin, sins by act and by person, laws and penalties, covenant curses, atonement and repentance, and how Jewish, Christian and Muslim traditions read it." },
  { href: CHARACTERS_PATH, title: "Character profiles", note: "One hundred people of the Bible: what their names are often taken to mean, family, key moments with verses, places, and how Jewish, Christian and Muslim traditions remember them." },
];
