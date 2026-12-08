/**
 * Sacred trees: research for the private lab (my brother, hub 2eb87843: "Trees. Across all religions, etc. How they are
 * depicted, used, renderings, in stories, all your suggestions too"). Read by src/components/trees-view.tsx.
 *
 * Grouped by theme. Each tree: the passage from the site's own books where we have it (quoted exactly as the book on
 * disk has it, checked Dec 8), how it is shown in art and ritual, and one line on what it means as the tradition itself
 * explains it. Beliefs are attributed, never ranked.
 *
 * `image` on a group is its painting (/lab-img/trees/<group>.webp), drawn only when set; `prompt` is the one-line brief
 * it is painted from (a symbolic scene, no faces, no depiction of God or of the Prophet Muhammad).
 */

/** A passage in one of the site's books: work, book and chapter ids as the reader has them. */
export type TextRef = { w: string; b: string; c: number; v?: number; to?: number; l: string };

export type Tree = {
  id: string;
  name: string;
  /** the tradition or source it belongs to */
  from: string;
  /** a short quotation from the site's own book, exactly as it reads there */
  quote?: { text: string; ref: TextRef };
  /** more passages in the site's books */
  read?: TextRef[];
  /** a book on Library Across (the other site) */
  library?: { label: string; href: string };
  /** what the texts and stories tell */
  story: string;
  /** how it is shown in art and used in ritual */
  art: string;
  /** what it means, as the tradition itself explains it (attributed) */
  meaning: string;
};

export type TreeGroup = { id: string; title: string; intro: string; image?: string; prompt: string; trees: Tree[] };

const LIBRARY = "https://libraryacross.com";
const GOLDEN_BOUGH = { label: "Frazer, The Golden Bough (1922): Balder and the Mistletoe", href: `${LIBRARY}/read/lit-golden-bough/golden-bough/164#v2` };

export const GROUPS: TreeGroup[] = [
  {
    id: "world", image: "/lab-img/trees/world.webp",
    title: "World trees",
    intro: "Trees that hold up, join or picture the whole world.",
    prompt: "A vast ash tree seen at dusk whose three roots reach down into mist, a spring and a dark hollow, an eagle in the crown and a squirrel on the trunk, stars caught in its branches.",
    trees: [
      {
        id: "yggdrasil",
        name: "Yggdrasil",
        from: "Norse",
        quote: { text: "An ash I know, Yggdrasil its name, / With water white is the great tree wet; / Thence come the dews that fall in the dales, / Green by Urth's well does it ever grow.", ref: { w: "edda", b: "poetic-edda", c: 1, v: 19, l: "Voluspo 19 (Poetic Edda)" } },
        read: [
          { w: "edda", b: "poetic-edda", c: 4, v: 31, to: 35, l: "Grimnismol 31-35: the three roots, the squirrel and the serpent" },
          { w: "edda", b: "poetic-edda", c: 2, v: 139, l: "Hovamol 139: Odin hangs on \"the windy tree\"" },
          { w: "prose-edda", b: "gylfaginning", c: 16, v: 4, l: "Gylfaginning: Yggdrasil shakes at Ragnarok" },
        ],
        story: "A great ash at the center of the worlds. Its three roots run to the realm of Hel, to the frost giants and to the world of men. An eagle sits at the top, the serpent Nithhogg gnaws below, and the squirrel Ratatosk runs between them carrying words. Odin hangs nine nights on \"the windy tree\" to win the runes. At Ragnarok the tree shakes, and two people hidden in a wood survive to begin again.",
        art: "No pre-Christian picture of Yggdrasil survives for certain. Icelandic manuscripts of the 1600s and 1700s draw it, and 19th-century book illustrations made the ash with its eagle and serpent familiar.",
        meaning: "In the Eddas the tree holds the worlds together and suffers with them: \"Yggdrasil's ash great evil suffers, / Far more than men do know.\"",
      },
      {
        id: "ashvattha",
        name: "The upside-down ashvattha",
        from: "Hindu",
        quote: { text: "With roots above, branches below, the Asvattha is said to be indestructible; the leaves of it are hymns; he who knoweth it is a Veda-knower.", ref: { w: "gita", b: "gita", c: 15, v: 1, l: "Bhagavad Gita 15:1" } },
        read: [
          { w: "gita", b: "gita", c: 15, v: 1, to: 4, l: "Bhagavad Gita 15:1-4: cutting the tree with non-attachment" },
          { w: "upanishads", b: "katha", c: 6, v: 1, l: "Katha Upanishad II.6.1: \"that ancient tree, whose roots grow upward\"" },
        ],
        story: "Krishna describes the world as an ashvattha (sacred fig) growing upside down: its root is above in the highest reality, its branches spread below through the world of action, and its leaves are the Vedic hymns. The Katha Upanishad uses the same picture of an eternal tree rooted above.",
        art: "Drawn in teaching diagrams and modern paintings as a tree hanging from the sky. The living ashvattha (Ficus religiosa, the peepal) is planted at temples and honored with water, lamps and threads tied around its trunk.",
        meaning: "The Gita teaches that the tree is the tangled world of becoming; it is to be cut down \"by the unswerving weapon of non-attachment\" so that one reaches the root, the source beyond it.",
      },
      {
        id: "sefirot",
        name: "The Kabbalah tree of life",
        from: "Jewish mysticism",
        quote: { text: "Ten are the ineffable Sephiroth. Twenty-two are the Letters, the Foundation of all things; there are Three Mothers, Seven Double and Twelve Simple letters.", ref: { w: "sepher-yetzirah", b: "sepher-yetzirah", c: 1, v: 2, l: "Sepher Yetzirah 1:2" } },
        story: "Sefer Yetzirah names ten sefirot and twenty-two letters as the paths of creation, but does not draw a tree. Later Kabbalah, from the Bahir and the Zohar on, speaks of the sefirot as a tree, and diagrams of ten circles in three columns joined by twenty-two paths became standard in the 16th and 17th centuries.",
        art: "A diagram, not a picture of a tree: ten circles, three pillars (mercy, judgment and the balance between), and lines for the Hebrew letters. Printed versions spread from the 16th and 17th centuries, including in Christian Kabbalah.",
        meaning: "Kabbalists read the diagram as a map of how the hidden God is made known, and of the path of the soul back toward God.",
      },
    ],
  },
  {
    id: "life", image: "/lab-img/trees/life.webp",
    title: "Trees of life and knowledge",
    intro: "The garden trees of Genesis, the tree beside the river of Revelation, and the sacred trees of Mesopotamia.",
    prompt: "A walled garden at first light with two trees at its center, one heavy with fruit and one glowing softly, a river parting into four streams and a flaming sword hanging in the air at the gate.",
    trees: [
      {
        id: "eden",
        name: "The two trees of Eden",
        from: "Jewish and Christian",
        quote: { text: "And out of the ground made the LORD God to grow every tree that is pleasant to the sight, and good for food; the tree of life also in the midst of the garden, and the tree of knowledge of good and evil.", ref: { w: "bible", b: "gen", c: 2, v: 9, l: "Genesis 2:9" } },
        read: [
          { w: "bible", b: "gen", c: 3, v: 1, to: 24, l: "Genesis 3" },
          { w: "bible", b: "pro", c: 3, v: 18, l: "Proverbs 3:18: wisdom is \"a tree of life\"" },
          { w: "ante-nicene-fathers", b: "irenaeus-3", c: 23, v: 6, l: "Irenaeus: why Adam was kept from the tree of life" },
        ],
        story: "God plants the tree of life and the tree of knowledge of good and evil in the middle of the garden and forbids the second. The man and woman eat, are sent out, and cherubim with a flaming sword guard the way to the tree of life.",
        art: "Western art usually paints the fruit as an apple, a later picture (Latin malum means both \"apple\" and \"evil\"); Genesis says only \"fruit\". Jewish tradition suggested a fig, grapes, wheat or a citron. A serpent wound around the trunk, often with a woman's face in medieval art, is a common image.",
        meaning: "In Jewish teaching the Torah itself is called a tree of life, sung when the scroll is returned to the ark (from Proverbs 3:18). Many Christian writers set the tree of the cross against the tree of Eden.",
      },
      {
        id: "revelation",
        name: "The tree of life in the new Jerusalem",
        from: "Christian",
        quote: { text: "In the midst of the street of it, and on either side of the river, was there the tree of life, which bare twelve manner of fruits, and yielded her fruit every month: and the leaves of the tree were for the healing of the nations.", ref: { w: "bible", b: "rev", c: 22, v: 2, l: "Revelation 22:2" } },
        read: [{ w: "bible", b: "ezk", c: 47, v: 12, l: "Ezekiel 47:12: trees by the river from the sanctuary" }],
        story: "At the end of the Bible the tree of life returns, on both banks of the river of life, bearing fruit every month. Ezekiel's vision of trees fed by water flowing from the Temple is its background.",
        art: "Apse mosaics in Rome, such as San Clemente (12th century), show the cross growing into a living vine with rivers flowing from its foot, joining Eden, the cross and Revelation in one picture.",
        meaning: "Christian readers take it as the promise that what was lost in Eden is given back: life with God and healing for the nations.",
      },
      {
        id: "assyrian",
        name: "The Assyrian sacred tree",
        from: "Ancient Mesopotamia",
        quote: { text: "Bearing its fruit (all) ruby, and hung about with (its) tendrils. / Fair for beholding, and azure the boskage it bore; (aye), 'twas bearing / Fruits (all) desirable unto the eye.", ref: { w: "gilgamesh", b: "gilgamesh", c: 9, v: 7, l: "Epic of Gilgamesh, Tablet 9: the garden of jewel trees" } },
        story: "In the palace of Ashurnasirpal II at Nimrud (9th century BCE), carved panels show a stylized tree of palmettes and looping bands, often flanked by the king and by winged figures holding a cone and a bucket. In the epic, Gilgamesh passes through a garden of trees whose fruit is precious stone.",
        art: "The reliefs, now in the British Museum and other museums, repeat the tree again and again in the throne room, sometimes under a winged disk. No Assyrian text explains it.",
        meaning: "Because no text explains it, scholars offer readings: fertility and abundance, the order of the world, or the king as its keeper. Some compare it with the later tree of life, which remains a proposal.",
      },
      {
        id: "huluppu",
        name: "Inanna's huluppu tree",
        from: "Sumerian",
        read: [{ w: "gilgamesh", b: "gilgamesh", c: 12, v: 1, l: "Epic of Gilgamesh, Tablet 12 (the Babylonian translation of the poem's second half)" }],
        story: "In the Sumerian poem \"Gilgamesh, Enkidu and the Netherworld\", the goddess Inanna rescues a huluppu tree (often translated \"willow\") from the Euphrates and plants it in her garden at Uruk. A snake nests in its roots, the Anzu bird in its crown and a dark maiden in its trunk. Gilgamesh drives them out and cuts the tree; from its wood come her chair and bed and his own two playthings, which fall into the underworld. The first part is not in the site's library; Tablet 12 of our Gilgamesh tells the rest.",
        art: "Known from clay tablets of the early second millennium BCE; no ancient picture of the tree itself is known.",
        meaning: "Scholars read it as a story of order brought to a wild thing, and of the hero's reach coming to its limit at the underworld.",
      },
    ],
  },
  {
    id: "awakening", image: "/lab-img/trees/awakening.webp",
    title: "Trees of awakening and teaching",
    intro: "Trees under which a teacher was born, woke, taught or met God.",
    prompt: "A broad fig tree with heart-shaped leaves over an empty stone seat strewn with flowers, a river beyond and two flowering sal trees in the distance, soft dawn light.",
    trees: [
      {
        id: "bodhi",
        name: "The Bodhi tree",
        from: "Buddhist",
        quote: { text: "At one time, when he was first awakened, the Buddha was staying in Uruvelā at the root of the tree of awakening on the bank of the Nerañjarā River.", ref: { w: "tipitaka", b: "ud", c: 1, v: 1, l: "Udana 1.1" } },
        read: [{ w: "jataka", b: "nidana", c: 1, v: 80, l: "Jataka, introduction: the Conqueror comes \"to the foot of the Bodhi-tree\"" }],
        story: "The Buddha sat under a sacred fig at Uruvela (today Bodh Gaya, India) and woke to the truth; the texts say he stayed at its root seven days afterward. Sri Lankan chronicles tell that a cutting was carried to Anuradhapura in the 3rd century BCE, where the Sri Maha Bodhi still grows.",
        art: "The earliest Buddhist carvings, at Bharhut and Sanchi, show the awakening as an empty seat beneath the tree, without a figure of the Buddha. Pilgrims water bodhi trees, hang flags and walk around them.",
        meaning: "For Buddhists the tree marks the place and moment of awakening, a reminder that it is possible; Japanese Buddhists keep Bodhi Day (Rohatsu) on December 8, and other traditions remember it on other dates, often within Vesak.",
      },
      {
        id: "sal",
        name: "The sal trees of birth and death",
        from: "Buddhist",
        quote: { text: "Now at that time the twin sal trees were in full blossom with flowers out of season. They sprinkled and bestrewed the Realized One's body in honor of the Realized One.", ref: { w: "tipitaka", b: "dn", c: 16, v: 182, l: "Digha Nikaya 16 (the Great Discourse on the Buddha's Extinguishment)" } },
        read: [{ w: "jataka", b: "nidana", c: 2, v: 25, l: "Jataka, introduction: the birth in the Lumbini grove of sal trees" }],
        story: "The Pali tradition says the Buddha was born in the Lumbini grove of sal trees, his mother holding a branch, and that he died lying between twin sal trees at Kusinara, which blossomed out of season.",
        art: "His mother Maya is shown standing, one arm raised to a branch, as the child comes from her side. The parinirvana is shown as the Buddha lying on his right side between two trees, with mourners around him, as at Ajanta; reclining figures such as Gal Vihara and Japan's nehan-zu paintings show the same scene.",
        meaning: "The trees frame a life from first breath to final release, and the out-of-season blossoms, in the sutta's words, honor the Realized One.",
      },
      {
        id: "mamre",
        name: "The oaks of Mamre",
        from: "Jewish, Christian and Muslim",
        quote: { text: "And the LORD appeared unto him in the plains of Mamre: and he sat in the tent door in the heat of the day;", ref: { w: "bible", b: "gen", c: 18, v: 1, l: "Genesis 18:1" } },
        read: [
          { w: "bible", b: "gen", c: 13, v: 18, l: "Genesis 13:18: Abram's altar at Mamre" },
          { w: "bible", b: "jdg", c: 4, v: 5, l: "Judges 4:5: Deborah judging under her palm tree" },
        ],
        story: "Abraham welcomes three visitors at Mamre, near Hebron, and hears that Sarah will have a son. The KJV says \"plains\"; the Hebrew word is usually translated \"oaks\" or \"terebinths\" in modern versions.",
        art: "Andrei Rublev's Trinity icon (15th century) shows the three visitors at a table with a small oak behind them. An old oak near Hebron, known as Abraham's Oak, has been visited by pilgrims for centuries.",
        meaning: "Jewish tradition holds Abraham up as the model of hospitality; many Orthodox Christians read the visit as an image of the Trinity; Muslims honor Abraham (Ibrahim) at Hebron.",
      },
    ],
  },
  {
    id: "cross", image: "/lab-img/trees/cross.webp",
    title: "The cross as a tree",
    intro: "Early Christians called the cross \"the tree\", and poets and painters followed.",
    prompt: "A tall cross made of living wood, its beams putting out green shoots and leaves, standing on a hill under a gold sky with a river flowing from its foot.",
    trees: [
      {
        id: "hanged-on-a-tree",
        name: "\"Hanged on a tree\"",
        from: "Christian",
        quote: { text: "The God of our fathers raised up Jesus, whom ye slew and hanged on a tree.", ref: { w: "bible", b: "act", c: 5, v: 30, l: "Acts 5:30" } },
        read: [
          { w: "bible", b: "act", c: 10, v: 39, l: "Acts 10:39" },
          { w: "bible", b: "gal", c: 3, v: 13, l: "Galatians 3:13" },
          { w: "bible", b: "deu", c: 21, v: 23, l: "Deuteronomy 21:23" },
          { w: "bible", b: "1pe", c: 2, v: 24, l: "1 Peter 2:24" },
          { w: "ante-nicene-fathers", b: "justin-trypho", c: 86, v: 1, l: "Justin Martyr: figures of the wood of the cross" },
        ],
        story: "The apostles' speeches in Acts, Paul and 1 Peter speak of the cross as \"the tree\", recalling Deuteronomy's law about one hanged on a tree. Justin Martyr in the 2nd century saw the cross foreshadowed by the tree of life and by Moses' rod.",
        art: "From the 4th century the jeweled cross (crux gemmata) and later the living cross, sprouting leaves, were painted and carved. The medieval Legend of the True Cross tells that its wood grew from a seed of Eden's tree, painted by Piero della Francesca at Arezzo (15th century).",
        meaning: "Christian writers from Irenaeus on say that what was lost by a tree was won back by a tree.",
      },
      {
        id: "rood",
        name: "The Dream of the Rood",
        from: "Christian (Old English)",
        story: "An Old English poem in which a dreamer sees the cross, and the tree itself speaks: it was cut from the forest edge, made to bear the young hero, and now is honored. The poem is in the Vercelli Book (late 10th century); lines of it are carved in runes on the Ruthwell Cross (8th century). It is not yet in the site's library.",
        art: "The Ruthwell Cross, a tall carved stone cross in Dumfriesshire, Scotland, with scenes from the Gospels and the runic verses on its sides.",
        meaning: "The tree tells the cross from its own side: it shared the suffering and now shares the glory, a way of saying the cross became a tree of life.",
      },
    ],
  },
  {
    id: "islam", image: "/lab-img/trees/islam.webp",
    title: "Trees in Islam",
    intro: "Trees in the Qur'an, with what comes from hadith marked as such.",
    prompt: "A great lote-tree at the edge of a starry sky, its branches veiled in light, an olive lamp glowing below in a niche of patterned tiles; no figures.",
    trees: [
      {
        id: "sidra",
        name: "The lote-tree of the utmost boundary (Sidrat al-Muntaha)",
        from: "Islamic",
        quote: { text: "By the lote-tree of the utmost boundary, / Nigh unto which is the Garden of Abode. / When that which shroudeth did enshroud the lote-tree,", ref: { w: "quran", b: "quran", c: 53, v: 14, to: 16, l: "Qur'an 53:14-16" } },
        story: "The Qur'an says the Prophet saw him a second time (most commentators say the angel Gabriel) by the lote-tree of the utmost boundary, near the Garden. Hadith of the Night Journey describe the tree in the seventh heaven, its fruits like great jars and its leaves like elephants' ears.",
        art: "Persian and Turkish manuscripts of the Night Journey paint it as a vast flowering tree. On this page no figure is shown.",
        meaning: "Commentators explain it as the boundary beyond which no creature's knowledge passes.",
      },
      {
        id: "olive",
        name: "The blessed olive of the Light Verse",
        from: "Islamic",
        quote: { text: "(This lamp is) kindled from a blessed tree, an olive neither of the East nor of the West, whose oil would almost glow forth (of itself) though no fire touched it. Light upon light.", ref: { w: "quran", b: "quran", c: 24, v: 35, l: "Qur'an 24:35" } },
        read: [
          { w: "quran", b: "quran", c: 95, v: 1, l: "Qur'an 95:1: \"By the fig and the olive\"" },
          { w: "quran", b: "quran", c: 14, v: 24, to: 26, l: "Qur'an 14:24-26: the good word as a good tree" },
        ],
        story: "God's light is likened to a lamp in a niche, lit from the oil of a blessed olive tree that belongs to neither East nor West. Elsewhere a good word is like a good tree, firmly rooted, its branches in the sky.",
        art: "The Light Verse is written on mosque lamps (the enameled glass lamps of Mamluk Cairo are famous), on prayer niches and on tiles.",
        meaning: "Commentators, among them al-Ghazali in The Niche of Lights, read the parable as layers of light leading the believer to God, \"light upon light\".",
      },
      {
        id: "ridwan",
        name: "The tree of the pledge",
        from: "Islamic",
        quote: { text: "Allah was well pleased with the believers when they swore allegiance unto thee beneath the tree, and He knew what was in their hearts, and He sent down peace of reassurance on them, and hath rewarded them with a near victory;", ref: { w: "quran", b: "quran", c: 48, v: 18, l: "Qur'an 48:18" } },
        story: "At al-Hudaybiyya in 628 CE, the Prophet's companions pledged their loyalty to him under a tree, the Pledge of Ridwan (good pleasure). The Qur'an names God's pleasure with them.",
        art: "There is no shrine: a well-known report says the caliph Umar had the tree cut down so that people would not venerate it; another report says its place was simply forgotten.",
        meaning: "Muslim tradition honors those who took the pledge, and the place reminds that loyalty and faith, not the tree, are what is praised.",
      },
      {
        id: "zaqqum",
        name: "The tree of Zaqqum and the forbidden tree",
        from: "Islamic",
        quote: { text: "Lo! it is a tree that springeth in the heart of hell. / Its crop is as it were the heads of devils", ref: { w: "quran", b: "quran", c: 37, v: 64, to: 65, l: "Qur'an 37:64-65" } },
        read: [
          { w: "quran", b: "quran", c: 44, v: 43, to: 46, l: "Qur'an 44:43-46" },
          { w: "quran", b: "quran", c: 7, v: 19, to: 22, l: "Qur'an 7:19-22: the tree in the Garden" },
          { w: "quran", b: "quran", c: 20, v: 120, l: "Qur'an 20:120: \"the tree of immortality\", in the devil's words" },
        ],
        story: "Zaqqum grows in hell, and its fruit is food for the wrongdoers. In the Garden, Adam and his wife are told not to come near one tree; the devil whispers that it is \"the tree of immortality\". The Qur'an names no fruit.",
        art: "Described in words, rarely pictured.",
        meaning: "Muslim teachers read Zaqqum as the bitter harvest of a life turned from God, the opposite of the trees of the Garden.",
      },
      {
        id: "tuba",
        name: "Tuba, the tree of Paradise (from hadith)",
        from: "Islamic (hadith)",
        read: [{ w: "quran", b: "quran", c: 13, v: 29, l: "Qur'an 13:29: \"Joy is for them\" (tuba lahum)" }],
        story: "Tuba is not named as a tree in the Qur'an; it comes from hadith. Al-Bukhari reports that in Paradise there is a tree in whose shade a rider could travel a hundred years. Other reports name a tree Tuba, and some commentators read the word in 13:29, translated \"joy\", as its name.",
        art: "Sufi poets and Persian painters picture a vast tree whose branches reach every dwelling of Paradise.",
        meaning: "In these reports and poems it stands for the endless joy and shade God gives the faithful.",
      },
    ],
  },
  {
    id: "peace", image: "/lab-img/trees/peace.webp",
    title: "The Tree of Peace",
    intro: "The Great White Pine of the Haudenosaunee (Iroquois) Confederacy.",
    prompt: "A tall white pine on a green hill with four white roots running to the four directions, an eagle perched at its top, and weapons laid in a stream beneath its roots.",
    trees: [
      {
        id: "great-white-pine",
        name: "The Great Tree of Peace",
        from: "Haudenosaunee",
        story: "As the Haudenosaunee tell it, the Peacemaker, with Hiawatha, brought the Mohawk, Oneida, Onondaga, Cayuga and Seneca nations together under the Great Law of Peace. He planted a great white pine at Onondaga; the nations buried their weapons beneath it, four white roots spread to the four directions so that others could follow them to its shelter, and an eagle at the top watches for danger. The Tuscarora joined in the 1700s. When the league began is debated, with proposals from the 1100s to the 1500s. The Great Law is kept in oral tradition and wampum; it is not in the site's library.",
        art: "Wampum belts record the union; the Hiawatha Belt, with four squares joined to a central tree, is the Haudenosaunee flag today. The pine and eagle appear in Haudenosaunee art and ceremony.",
        meaning: "The tree stands for the peace of the Great Law, a shelter open to any nation that follows the roots to it. The English phrase \"bury the hatchet\" is often traced to this story.",
      },
    ],
  },
  {
    id: "groves", image: "/lab-img/trees/groves.webp",
    title: "Sacred groves and shrine trees",
    intro: "Trees set apart where people meet the holy: shrine trees, oracle oaks and churchyard yews.",
    prompt: "A great old cedar wrapped in a thick straw rope hung with white zigzag paper, standing in a quiet grove with moss, stone lanterns and morning mist.",
    trees: [
      {
        id: "shinboku",
        name: "Shinboku and sakaki",
        from: "Shinto",
        quote: { text: "pulling up by pulling its roots a true cleyera japonica with five hundred [branches] from the Heavenly Mount Kagu, and taking and putting upon its upper branches the augustly complete [string] of curved jewels", ref: { w: "kojiki", b: "kojiki", c: 16, v: 2, l: "Kojiki: the Door of the Heavenly Rock-Dwelling" } },
        story: "When the sun goddess Amaterasu hides in the rock cave, the gods uproot a sakaki tree (cleyera) and hang it with jewels, a mirror and cloth offerings to draw her out. Old trees at many shrines are honored as shinboku, \"god trees\".",
        art: "A shinboku is tied with a shimenawa, a rope of rice straw hung with zigzag paper streamers (shide). Sakaki branches are set on altars, and a branch with paper (tamagushi) is offered in worship.",
        meaning: "In Shinto teaching such a tree can be a yorishiro, a place where the kami come to dwell or descend.",
      },
      {
        id: "druid-oaks",
        name: "Druid oaks and Dodona's oracle",
        from: "Celtic and Greek",
        quote: { text: "the king said Ulysses had gone to Dodona that he might learn Jove's mind from the god's high oak tree", ref: { w: "odyssey", b: "odyssey", c: 14, v: 18, l: "Odyssey, Book 14" } },
        read: [{ w: "pausanias", b: "pausanias", c: 17, v: 5, l: "Pausanias 1.17: the sanctuary and oak of Zeus at Dodona" }],
        library: GOLDEN_BOUGH,
        story: "The Roman writer Pliny the Elder reports that the druids of Gaul held nothing more sacred than mistletoe growing on an oak, chose oak woods for their groves and performed no rite without oak leaves. In Greece, Zeus was thought to speak at Dodona through the rustling of his sacred oak.",
        art: "Druids left no writings or pictures of their own; images of druids cutting mistletoe with a golden sickle come from Pliny's account and from 18th and 19th century artists.",
        meaning: "As Pliny tells it, whatever grew on an oak was taken as sent from heaven, a sign the tree had been chosen by the god.",
      },
      {
        id: "yew",
        name: "Churchyard yews",
        from: "British and Irish",
        story: "Ancient yews grow in many churchyards in Britain and Ireland, some thought to be older than the churches beside them. Estimates of the oldest, such as the Fortingall Yew in Scotland, vary widely, from about 2,000 to 5,000 years.",
        art: "Yew branches were carried on Palm Sunday in parts of Britain and laid in graves. Much of what is said about Celtic yew worship comes from later folklore, since the pre-Christian Celts wrote little down.",
        meaning: "An evergreen that lives for centuries and regrows from its own fallen branches, the yew is read in Christian churchyards as a sign of death and resurrection.",
      },
      {
        id: "devrai",
        name: "Sacred groves of India",
        from: "Hindu and local traditions",
        story: "Across India, villages protect patches of forest as sacred groves (devrai in Maharashtra, kavu in Kerala, orans in Rajasthan, and many other names), often around a shrine of a local goddess or god.",
        art: "Usually nothing is built: the grove itself is the shrine, with a stone, a small image or offerings at its heart. Cutting the trees is forbidden by custom.",
        meaning: "Villagers say the grove belongs to the deity; ecologists note that the custom has kept old forests and springs alive.",
      },
    ],
  },
  {
    id: "parables", image: "/lab-img/trees/parables.webp",
    title: "Parables and fables",
    intro: "Trees in stories told to teach.",
    prompt: "A small mustard plant grown into a tree full of nesting birds, a bare fig tree beside a dusty road, and a bramble among olive, fig and vine on a hillside.",
    trees: [
      {
        id: "mustard",
        name: "The mustard seed",
        from: "Christian",
        quote: { text: "Which indeed is the least of all seeds: but when it is grown, it is the greatest among herbs, and becometh a tree, so that the birds of the air come and lodge in the branches thereof.", ref: { w: "bible", b: "mat", c: 13, v: 32, l: "Matthew 13:32" } },
        read: [
          { w: "bible", b: "mrk", c: 4, v: 30, to: 32, l: "Mark 4:30-32" },
          { w: "bible", b: "luk", c: 13, v: 18, to: 19, l: "Luke 13:18-19" },
        ],
        story: "Jesus likens the kingdom of heaven to a tiny seed that grows into a tree where birds nest.",
        art: "Painted in Bible illustrations and stained glass as a great bush full of birds; mustard seeds are given as keepsakes of faith.",
        meaning: "Christian readers take it as the kingdom's small beginning and great end; the birds recall Daniel's tree and Ezekiel's cedar, a shelter for the nations.",
      },
      {
        id: "fig",
        name: "The fig tree without fruit",
        from: "Christian",
        quote: { text: "And seeing a fig tree afar off having leaves, he came, if haply he might find any thing thereon: and when he came to it, he found nothing but leaves; for the time of figs was not yet.", ref: { w: "bible", b: "mrk", c: 11, v: 13, l: "Mark 11:13" } },
        read: [
          { w: "bible", b: "mrk", c: 11, v: 20, to: 21, l: "Mark 11:20-21" },
          { w: "bible", b: "mat", c: 21, v: 19, l: "Matthew 21:19" },
          { w: "bible", b: "luk", c: 13, v: 6, to: 9, l: "Luke 13:6-9: the parable of the barren fig tree" },
        ],
        story: "Jesus curses a leafy fig tree with no fruit, and the next morning it has withered. Mark sets the story around the cleansing of the Temple. In Luke a parable gives a barren fig tree one more year.",
        art: "Shown in medieval Gospel books and in Bible illustrations; the withered tree is often set beside the Temple.",
        meaning: "Many interpreters read it as an acted parable about fruitless worship; Luke's version speaks of patience and a last chance.",
      },
      {
        id: "jotham",
        name: "Jotham's fable of the trees",
        from: "Jewish and Christian",
        quote: { text: "The trees went forth on a time to anoint a king over them; and they said unto the olive tree, Reign thou over us.", ref: { w: "bible", b: "jdg", c: 9, v: 8, l: "Judges 9:8" } },
        read: [{ w: "bible", b: "jdg", c: 9, v: 8, to: 15, l: "Judges 9:8-15" }],
        story: "The trees look for a king. The olive, the fig and the vine each refuse, unwilling to give up their good gifts; only the bramble accepts, offering shade it cannot give and threatening fire.",
        art: "Rarely painted; it is told and retold as one of the oldest fables in the Bible.",
        meaning: "Jotham tells it against Abimelech, who made himself king: worthy people decline power, and the worthless grasp it.",
      },
      {
        id: "psalm1",
        name: "The tree by the water",
        from: "Jewish and Christian",
        quote: { text: "And he shall be like a tree planted by the rivers of water, that bringeth forth his fruit in his season; his leaf also shall not wither; and whatsoever he doeth shall prosper.", ref: { w: "bible", b: "psa", c: 1, v: 3, l: "Psalm 1:3" } },
        read: [{ w: "bible", b: "jer", c: 17, v: 8, l: "Jeremiah 17:8" }],
        story: "The first psalm compares the one who delights in the law of the LORD to a well-watered tree; Jeremiah uses the same picture for the one who trusts in the LORD.",
        art: "A favorite image for psalters, synagogue art and school mottos.",
        meaning: "Jewish and Christian readers take it as a picture of a life rooted in God's word that stays green in drought.",
      },
      {
        id: "daniel4",
        name: "Nebuchadnezzar's great tree",
        from: "Jewish and Christian",
        quote: { text: "I saw, and behold a tree in the midst of the earth, and the height thereof was great.", ref: { w: "bible", b: "dan", c: 4, v: 10, l: "Daniel 4:10" } },
        read: [{ w: "bible", b: "dan", c: 4, v: 20, to: 22, l: "Daniel 4:20-22: \"It is thou, O king\"" }],
        story: "The king dreams of a tree that reaches heaven and shelters every creature, then is cut down to a stump. Daniel explains: the tree is the king, who will be brought low until he knows that the Most High rules.",
        art: "Shown in medieval Apocalypse and Bible manuscripts as a great tree with an angel calling for its cutting.",
        meaning: "Readers take it as a warning against pride, with hope kept in the stump left in the ground.",
      },
    ],
  },
  {
    id: "more", image: "/lab-img/trees/more.webp",
    title: "More sacred trees",
    intro: "The peepal and banyan, the wishing tree, the menorah, the Tree of Jesse and the Christmas tree.",
    prompt: "A great banyan with hanging roots and red threads tied around its trunk, beside it a seven-branched lampstand shaped like an almond tree and a small candle-lit evergreen in winter snow.",
    trees: [
      {
        id: "peepal-banyan",
        name: "Peepal and banyan",
        from: "Hindu",
        quote: { text: "My son, that subtile essence which you do not perceive there, of that very essence this great Nyagrodha tree exists.", ref: { w: "upanishads", b: "chandogya", c: 109, v: 2, l: "Chandogya Upanishad VI.12" } },
        read: [
          { w: "gita", b: "gita", c: 10, v: 26, l: "Bhagavad Gita 10:26: among trees, the Asvattha" },
          { w: "upanishads", b: "mundaka", c: 5, v: 1, l: "Mundaka Upanishad III.1: two birds on one tree" },
        ],
        story: "In the Chandogya Upanishad a father breaks open a banyan (nyagrodha) fruit and a seed to show his son the unseen essence from which the great tree grows, ending \"thou, O Svetaketu, art it\" (often given as \"Thou art that\"). In the Gita, Krishna says that among trees he is the ashvattha. The Mundaka Upanishad pictures two birds on one tree, one eating its fruit, one watching.",
        art: "Women circle peepal and banyan trees tying threads; on Vat Purnima many married women in western India tie threads around a banyan, remembering Savitri, who won her husband back from death. Shrines and small images often sit at the foot of these trees.",
        meaning: "Hindu teachers read the peepal and banyan as signs of the divine in the living world, and the banyan's spreading, re-rooting branches as a picture of endless life.",
      },
      {
        id: "kalpavriksha",
        name: "Kalpavriksha, the wish-fulfilling tree",
        from: "Hindu and Jain",
        quote: { text: "Next, from the whirlpool of the deep, sprang the celestial Parijata tree, the delight of the nymphs of heaven, perfuming the world with its blossoms.", ref: { w: "vishnu-purana", b: "vp1", c: 9, v: 10, l: "Vishnu Purana 1.9: the churning of the ocean" } },
        read: [{ w: "vishnu-purana", b: "vp5", c: 30, v: 3, l: "Vishnu Purana 5.30: Krishna carries off the Parijata tree" }],
        story: "Hindu stories tell of trees in Indra's heaven that grant every wish; the Parijata rises from the churning of the ocean of milk, and Krishna later carries it to earth for Satyabhama. In Jain teaching, wish-fulfilling trees (kalpavrikshas) gave people all they needed in the happy ages of the world, before work and kings were needed.",
        art: "Carved on temple gateways and Buddhist and Jain monuments as a tree hung with jewels and cloth. Many people today call a generous tree, such as the coconut palm, a kalpavriksha.",
        meaning: "In these traditions it stands for divine abundance, and, in Jain teaching, for a time before need and toil.",
      },
      {
        id: "menorah",
        name: "The menorah as an almond tree",
        from: "Jewish",
        quote: { text: "Three bowls made like unto almonds, with a knop and a flower in one branch; and three bowls made like almonds in the other branch, with a knop and a flower: so in the six branches that come out of the candlestick.", ref: { w: "bible", b: "exo", c: 25, v: 33, l: "Exodus 25:33" } },
        story: "The lampstand of the Tabernacle has a central shaft and six branches with cups shaped like almond blossoms, knobs and flowers.",
        art: "The seven-branched menorah, carved on the Arch of Titus in Rome, is a symbol of Judaism and the emblem of the State of Israel.",
        meaning: "Many Jewish and Christian readers see in it a stylized tree of light, recalling the tree of life; the almond, the first tree to blossom in the land, is read as a sign of watchfulness.",
      },
      {
        id: "jesse",
        name: "The Tree of Jesse",
        from: "Christian",
        quote: { text: "And there shall come forth a rod out of the stem of Jesse, and a Branch shall grow out of his roots:", ref: { w: "bible", b: "isa", c: 11, v: 1, l: "Isaiah 11:1" } },
        story: "Isaiah promises a shoot from the stump of Jesse, David's father. Christians read it as a prophecy of Christ, born of David's line.",
        art: "From the 11th and 12th centuries Jesse is shown asleep with a tree rising from his body, bearing kings, then Mary, then Christ at the top. The windows at Saint-Denis and the west front of Chartres Cathedral (12th century) are well-known examples, and the design spread to manuscripts, carving and church windows across Europe.",
        meaning: "Christian art uses it to show God's promise carried through generations to its fulfilment.",
      },
      {
        id: "christmas-tree",
        name: "The Christmas tree",
        from: "Christian (European custom)",
        story: "Decorated evergreens at Christmas appear in records from German-speaking lands and the Baltic in the 1500s; some historians link them to the \"paradise tree\" hung with apples for medieval plays of Adam and Eve on December 24. The custom spread through Germany, then to Britain, where a picture of Queen Victoria's family tree in 1848 made it popular, and on to America.",
        art: "Candles, later electric lights, apples and glass ornaments, a star or angel at the top; the Advent Jesse tree is a related custom.",
        meaning: "Christians often explain the evergreen as a sign of everlasting life, and its lights as Christ the light of the world.",
      },
    ],
  },
];

/** Every tree, with its group. */
export const ALL_TREES = GROUPS.flatMap((g) => g.trees.map((t) => ({ ...t, group: g.id })));
