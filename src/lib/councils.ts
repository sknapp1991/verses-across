/**
 * Councils and creeds: research for the private lab (my brother, hub 0d34b9d7: "the following of all councils and
 * creeds in the formation of christianity, from beginning to current day"). Read by src/components/councils-view.tsx.
 *
 * Each entry: when and where, who called it, the question it settled, the outcome in plain words, and who receives it
 * today, attributed ("Catholics count it as ..."), never ranked. Excerpts only where the English is public domain
 * (the KJV, the 1662 Book of Common Prayer, Schaff's Creeds of Christendom, the 1921 Triglot Concordia, and our own
 * books). `read` points into the site's own books (data/catalog.json ids); every passage was checked on disk (Dec 8).
 */

/** A passage in one of the site's books: work, book and chapter ids as the reader has them. */
export type TextRef = { w: string; b: string; c: number; v?: number; to?: number; l: string };

export const TRADITIONS = [
  { id: "catholic", name: "Catholic" },
  { id: "orthodox", name: "Eastern Orthodox" },
  { id: "oriental", name: "Oriental Orthodox" },
  { id: "east", name: "Church of the East" },
  { id: "protestant", name: "Protestant" },
] as const;
export type Trad = (typeof TRADITIONS)[number]["id"];

export const ERAS = [
  { id: "apostles", name: "Apostles", span: "to 100", from: -Infinity },
  { id: "early", name: "Early church", span: "100 to 451", from: 100 },
  { id: "eastwest", name: "East and West", span: "452 to 1054", from: 452 },
  { id: "medieval", name: "Middle Ages", span: "1055 to 1500", from: 1055 },
  { id: "reform", name: "Reformations", span: "1501 to 1700", from: 1501 },
  { id: "modern", name: "Modern", span: "1701 to today", from: 1701 },
] as const;
export type Era = (typeof ERAS)[number]["id"];
export const eraOf = (year: number): Era => [...ERAS].reverse().find((e) => year >= e.from)!.id;

export const KINDS = {
  council: "Council",
  synod: "Regional synod",
  creed: "Creed",
  confession: "Confession",
  declaration: "Joint declaration",
  event: "Turning point",
} as const;
export type Kind = keyof typeof KINDS;

/** How a tradition receives it: "yes" (holds it), "some" (in part, or some churches within it), "no" (does not). */
export type Reception = { t: Trad; how: "yes" | "some" | "no"; note: string };

export type Entry = {
  id: string;
  name: string;
  kind: Kind;
  /** for sorting and the era filter (the first year when it ran over several) */
  year: number;
  /** as written ("325", "1545 to 1563", "c. 48 to 50") */
  date: string;
  place: string;
  calledBy: string;
  question: string;
  outcome: string;
  accepts: Reception[];
  /** a short public-domain excerpt */
  excerpt?: { text: string; source: string };
  /** where to read it, or about it, in the site's own books */
  read?: TextRef[];
  /** one more line worth knowing */
  note?: string;
};

const PROT_FOUR = "Lutheran, Reformed and Anglican confessions accept its teaching as agreeing with Scripture, not as an authority above it.";

export const ENTRIES: Entry[] = [
  /* ---------------- the apostles ---------------- */
  {
    id: "jerusalem",
    name: "The Jerusalem council",
    kind: "council",
    year: 49,
    date: "c. 48 to 50",
    place: "Jerusalem",
    calledBy: "The apostles and elders of the Jerusalem church, after Paul and Barnabas came up from Antioch. James spoke last.",
    question: "Must Gentiles who believe in Jesus be circumcised and keep the law of Moses?",
    outcome: "No. A letter went out asking Gentile believers to keep away from food offered to idols, from blood, from what is strangled and from sexual immorality.",
    accepts: [
      { t: "catholic", how: "yes", note: "In Scripture; often called the first council, but not counted among the numbered ecumenical councils." },
      { t: "orthodox", how: "yes", note: "In Scripture; often called the Apostolic Council." },
      { t: "oriental", how: "yes", note: "In Scripture." },
      { t: "east", how: "yes", note: "In Scripture." },
      { t: "protestant", how: "yes", note: "In Scripture; many point to it as a model for church decisions." },
    ],
    excerpt: {
      text: "For it seemed good to the Holy Ghost, and to us, to lay upon you no greater burden than these necessary things; That ye abstain from meats offered to idols, and from blood, and from things strangled, and from fornication: from which if ye keep yourselves, ye shall do well.",
      source: "Acts 15:28-29, KJV",
    },
    read: [
      { w: "bible", b: "act", c: 15, v: 1, to: 29, l: "Acts 15:1-29" },
      { w: "bible", b: "gal", c: 2, v: 1, to: 10, l: "Galatians 2:1-10" },
    ],
    note: "Galatians 2 gives Paul's own account of a meeting in Jerusalem; scholars debate whether it is the same meeting.",
  },

  /* ---------------- the early church ---------------- */
  {
    id: "rule-of-faith",
    name: "The rule of faith",
    kind: "creed",
    year: 180,
    date: "c. 180 to 200",
    place: "Gaul and North Africa (in the writings of Irenaeus of Lyon and Tertullian of Carthage)",
    calledBy: "No council: teachers summed up what the churches taught at baptism and in preaching.",
    question: "What is the faith handed down from the apostles, against teachers who claimed secret knowledge?",
    outcome: "Short summaries of one God the Creator, Christ born, crucified and raised, and the Holy Spirit. They are not one fixed text, but their shape is the shape of the later creeds.",
    accepts: [
      { t: "catholic", how: "yes", note: "Read as early witnesses to the faith." },
      { t: "orthodox", how: "yes", note: "Read as early witnesses to the faith." },
      { t: "oriental", how: "yes", note: "Read as early witnesses to the faith." },
      { t: "east", how: "yes", note: "Read as early witnesses to the faith." },
      { t: "protestant", how: "yes", note: "Often read as early witnesses that agree with Scripture." },
    ],
    excerpt: {
      text: "The Church, though dispersed throughout the whole world, even to the ends of the earth, has received from the apostles and their disciples this faith: [She believes] in one God, the Father Almighty, Maker of heaven, and earth, and the sea, and all things that are in them; and in one Christ Jesus, the Son of God, who became incarnate for our salvation; ...",
      source: "Irenaeus, Against Heresies 1.10.1 (Ante-Nicene Fathers)",
    },
    read: [
      { w: "ante-nicene-fathers", b: "irenaeus-1", c: 10, v: 1, l: "Irenaeus, Against Heresies 1.10" },
      { w: "ante-nicene-fathers", b: "tertullian-prescription", c: 13, v: 1, l: "Tertullian, Prescription against Heretics 13" },
    ],
  },
  {
    id: "apostles-creed",
    name: "The Apostles' Creed",
    kind: "creed",
    year: 200,
    date: "Grew from c. 200 (the Old Roman Creed) to its present form by the 8th century",
    place: "Rome and the Latin West",
    calledBy: "No council: a baptismal creed that grew in use. A legend says each of the twelve apostles wrote one line; historians do not hold this.",
    question: "What does a person confess at baptism?",
    outcome: "A three-part creed (Father, Son, Holy Spirit) that became the West's common baptismal and teaching creed.",
    accepts: [
      { t: "catholic", how: "yes", note: "Said at baptism and in prayer; taught in catechisms." },
      { t: "orthodox", how: "some", note: "Not used in the liturgy; the Nicene Creed is the creed of the Orthodox Church, though the content is largely shared." },
      { t: "oriental", how: "some", note: "Not part of their liturgies; they confess the Nicene Creed." },
      { t: "east", how: "some", note: "Not part of their liturgy; they confess the Nicene Creed." },
      { t: "protestant", how: "yes", note: "Used by Lutheran, Reformed, Anglican, Methodist and many other churches." },
    ],
    excerpt: {
      text: "I believe in God, the Father Almighty, Creator of heaven and earth; and in Jesus Christ, His only Son, our Lord; who was conceived by the Holy Ghost, born of the Virgin Mary, suffered under Pontius Pilate, was crucified; died, and was buried.",
      source: "The Baltimore Catechism (1885)",
    },
    read: [
      { w: "baltimore-catechism", b: "no-1", c: 1, v: 12, l: "Baltimore Catechism No. 1, question 12" },
      { w: "baltimore-catechism", b: "no-3", c: 38, v: 51, l: "Baltimore Catechism No. 3: why it is called the Apostles' Creed" },
    ],
  },
  {
    id: "nicaea-1",
    name: "First Council of Nicaea",
    kind: "council",
    year: 325,
    date: "325",
    place: "Nicaea (today Iznik, Turkey)",
    calledBy: "Emperor Constantine I. Tradition counts 318 bishops; ancient reports range from about 250 to 318.",
    question: "Is the Son of God a created being, as Arius of Alexandria taught, or truly God with the Father?",
    outcome: "The Son is \"of one substance\" (homoousios) with the Father, \"begotten, not made\". Arius was condemned. The council also set a common way to date Easter and issued 20 canons.",
    accepts: [
      { t: "catholic", how: "yes", note: "The 1st ecumenical council." },
      { t: "orthodox", how: "yes", note: "The 1st ecumenical council." },
      { t: "oriental", how: "yes", note: "One of the three councils they receive." },
      { t: "east", how: "yes", note: "Received; its creed was adopted at the Synod of Seleucia-Ctesiphon in 410." },
      { t: "protestant", how: "yes", note: PROT_FOUR },
    ],
    excerpt: {
      text: "We believe in one God, the Father Almighty, Maker of all things visible and invisible. And in one Lord Jesus Christ, the Son of God, begotten of the Father, the only-begotten; that is, of the essence of the Father, God of God, Light of Light, very God of very God, begotten, not made, being of one substance with the Father.",
      source: "The Creed of 325, from Schaff, The Creeds of Christendom (1877)",
    },
  },
  {
    id: "carthage-397",
    name: "Councils of Hippo and Carthage",
    kind: "synod",
    year: 393,
    date: "393 and 397",
    place: "Hippo Regius and Carthage (North Africa)",
    calledBy: "The bishops of the African church; Augustine of Hippo took part.",
    question: "Which books are read in church as Scripture?",
    outcome: "A list of the books of the Old and New Testaments. Its Old Testament includes the books Protestants later called the Apocrypha, and its New Testament has the 27 books found in Bibles today.",
    accepts: [
      { t: "catholic", how: "yes", note: "Regional councils; Catholics see their list confirmed by the Council of Trent." },
      { t: "orthodox", how: "some", note: "Their canons were later received in Orthodox canon law; the Orthodox Old Testament is somewhat larger." },
      { t: "protestant", how: "some", note: "Protestants keep the same 27 New Testament books but a shorter Old Testament." },
    ],
  },
  {
    id: "constantinople-1",
    name: "First Council of Constantinople",
    kind: "council",
    year: 381,
    date: "381",
    place: "Constantinople (today Istanbul)",
    calledBy: "Emperor Theodosius I.",
    question: "Is the Holy Spirit fully God? And did Christ have a full human mind and soul (against Apollinarius)?",
    outcome: "Yes to both. It confirmed Nicaea and is linked with the longer creed churches say today, which calls the Spirit \"the Lord and giver of life\". It also ranked Constantinople second after Rome.",
    accepts: [
      { t: "catholic", how: "yes", note: "The 2nd ecumenical council." },
      { t: "orthodox", how: "yes", note: "The 2nd ecumenical council." },
      { t: "oriental", how: "yes", note: "One of the three councils they receive." },
      { t: "east", how: "yes", note: "Usually counted as received, with Nicaea; the later councils are not." },
      { t: "protestant", how: "yes", note: PROT_FOUR },
    ],
  },
  {
    id: "niceno-constantinopolitan",
    name: "The Nicene (Niceno-Constantinopolitan) Creed",
    kind: "creed",
    year: 381,
    date: "Linked with 381; first quoted in the records of Chalcedon, 451",
    place: "Constantinople",
    calledBy: "Received at the councils of Constantinople (381) and Chalcedon (451).",
    question: "One creed for the whole church on the Father, the Son and the Spirit.",
    outcome: "The creed most widely shared among Christians, said at the Eucharist in many churches. In the West, the words \"and the Son\" (filioque) were later added to say where the Spirit proceeds from; the Eastern churches did not accept the addition.",
    accepts: [
      { t: "catholic", how: "yes", note: "Said at Mass, with the filioque in the Latin rite." },
      { t: "orthodox", how: "yes", note: "Said at every Divine Liturgy, without the filioque." },
      { t: "oriental", how: "yes", note: "Their creed, without the filioque." },
      { t: "east", how: "yes", note: "They confess the Nicene faith in their own form of the creed." },
      { t: "protestant", how: "yes", note: "Used by Lutheran, Anglican, Reformed, Methodist and other churches, most with the filioque." },
    ],
    excerpt: {
      text: "I believe in one God the Father Almighty, Maker of heaven and earth, And of all things visible and invisible: And in one Lord Jesus Christ, the only-begotten Son of God, Begotten of his Father before all worlds, God of God, Light of Light, Very God of very God, Begotten, not made, Being of one substance with the Father, By whom all things were made ... And I believe in the Holy Ghost, The Lord and giver of life, Who proceedeth from the Father and the Son.",
      source: "Book of Common Prayer (1662), with the filioque as the Church of England says it",
    },
    read: [{ w: "summa", b: "summa-2-2", c: 1, v: 9, l: "Thomas Aquinas on why the faith is put in a creed (Summa II-II, q. 1, a. 9 and 10)" }],
  },
  {
    id: "seleucia-410",
    name: "Synod of Seleucia-Ctesiphon (the Synod of Isaac)",
    kind: "synod",
    year: 410,
    date: "410",
    place: "Seleucia-Ctesiphon, the Persian capital (in today's Iraq)",
    calledBy: "Catholicos Isaac, with the leave of the Persian king Yazdegerd I.",
    question: "How should the church in the Persian Empire be ordered, and what creed should it hold?",
    outcome: "The church in Persia adopted the Creed of Nicaea and the Western canons and organized under one head, the bishop of Seleucia-Ctesiphon.",
    accepts: [{ t: "east", how: "yes", note: "A founding synod of the Church of the East." }],
  },
  {
    id: "ephesus",
    name: "Council of Ephesus",
    kind: "council",
    year: 431,
    date: "431",
    place: "Ephesus (near Selçuk, Turkey)",
    calledBy: "Emperor Theodosius II. Cyril of Alexandria led the majority.",
    question: "Is Mary rightly called Theotokos, \"God-bearer\"? Nestorius of Constantinople preferred \"Christ-bearer\".",
    outcome: "Theotokos was affirmed: the one born of Mary is God the Son made man. Nestorius was deposed.",
    accepts: [
      { t: "catholic", how: "yes", note: "The 3rd ecumenical council." },
      { t: "orthodox", how: "yes", note: "The 3rd ecumenical council." },
      { t: "oriental", how: "yes", note: "The last of the three councils they receive." },
      { t: "east", how: "no", note: "Not received; the Church of the East honors Nestorius as a teacher, while saying it does not hold the views charged against him." },
      { t: "protestant", how: "yes", note: PROT_FOUR },
    ],
  },
  {
    id: "chalcedon",
    name: "Council of Chalcedon",
    kind: "council",
    year: 451,
    date: "451",
    place: "Chalcedon (today Kadıköy, Istanbul)",
    calledBy: "Emperor Marcian, with Pope Leo I's letter (the Tome of Leo) read and approved.",
    question: "How are God and man joined in Christ: one nature after the union, or two?",
    outcome: "One person in two natures, divine and human, \"without confusion, without change, without division, without separation\". The churches of Egypt, Syria and Armenia that held to Cyril's \"one incarnate nature\" did not accept it, and a lasting split followed.",
    accepts: [
      { t: "catholic", how: "yes", note: "The 4th ecumenical council." },
      { t: "orthodox", how: "yes", note: "The 4th ecumenical council." },
      { t: "oriental", how: "no", note: "Not received; they confess Christ as one incarnate nature of God the Word, fully divine and fully human." },
      { t: "east", how: "no", note: "Not among its councils; it keeps its own formulas from its synods." },
      { t: "protestant", how: "yes", note: PROT_FOUR },
    ],
    excerpt: {
      text: "One and the same Christ, Son, Lord, Only-begotten, to be acknowledged in two natures, inconfusedly, unchangeably, indivisibly, inseparably; the distinction of natures being by no means taken away by the union, but rather the property of each nature being preserved.",
      source: "The Definition of Chalcedon, from Schaff, The Creeds of Christendom (1877)",
    },
  },
  {
    id: "athanasian",
    name: "The Athanasian Creed (Quicunque vult)",
    kind: "creed",
    year: 500,
    date: "Probably late 5th or 6th century",
    place: "Probably southern Gaul",
    calledBy: "No council. It bears Athanasius' name, but most scholars date it well after him and think it was first written in Latin.",
    question: "How to speak of the Trinity and of Christ's two natures, in a creed to be learned and sung.",
    outcome: "A long creed in short lines on the Trinity and the incarnation, with warnings for those who do not hold it.",
    accepts: [
      { t: "catholic", how: "yes", note: "Long said in the Divine Office; one of the three creeds of the West." },
      { t: "orthodox", how: "some", note: "Not used in worship; sometimes printed without the filioque." },
      { t: "protestant", how: "some", note: "In the Lutheran Book of Concord and the Church of England's Articles; many other churches do not use it." },
    ],
    excerpt: {
      text: "And the Catholic Faith is this: That we worship one God in Trinity, and Trinity in Unity; Neither confounding the Persons: nor dividing the Substance.",
      source: "Book of Common Prayer (1662), spelling modernized",
    },
  },

  /* ---------------- East and West ---------------- */
  {
    id: "orange",
    name: "Second Council of Orange",
    kind: "synod",
    year: 529,
    date: "529",
    place: "Orange (Arausio), in southern Gaul",
    calledBy: "Caesarius of Arles and the bishops of the region; Pope Boniface II confirmed it in 531.",
    question: "Does a person make the first move toward faith alone, with grace helping afterward (a view later called semi-Pelagian)?",
    outcome: "No: even the beginning of faith and the first desire for it are gifts of grace. It also rejected the idea that God predestines anyone to evil.",
    accepts: [
      { t: "catholic", how: "yes", note: "A regional council whose canons received papal approval." },
      { t: "protestant", how: "some", note: "Often cited by Lutheran and Reformed writers on grace." },
    ],
  },
  {
    id: "constantinople-2",
    name: "Second Council of Constantinople",
    kind: "council",
    year: 553,
    date: "553",
    place: "Constantinople",
    calledBy: "Emperor Justinian I. Pope Vigilius at first held back and later agreed.",
    question: "Should three writers seen as close to Nestorius (the \"Three Chapters\") be condemned, to win back those who rejected Chalcedon?",
    outcome: "The Three Chapters were condemned, and Chalcedon was read in the light of Cyril of Alexandria. The hoped-for reunion did not come.",
    accepts: [
      { t: "catholic", how: "yes", note: "The 5th ecumenical council." },
      { t: "orthodox", how: "yes", note: "The 5th ecumenical council." },
      { t: "east", how: "no", note: "Not received; it condemned Theodore of Mopsuestia, whom the Church of the East honors." },
      { t: "protestant", how: "some", note: "Lutheran and Anglican writers often accept the first six councils' teaching on Christ; others name only the first four." },
    ],
  },
  {
    id: "toledo-3",
    name: "Third Council of Toledo",
    kind: "synod",
    year: 589,
    date: "589",
    place: "Toledo, in the Visigothic kingdom of Spain",
    calledBy: "King Reccared I, who had turned from Arian to Nicene faith.",
    question: "Bringing the Visigoths from Arian belief into the Nicene church.",
    outcome: "The king and nobles accepted the Nicene faith. The creed was said with \"and the Son\" (filioque), the earliest well-known council to use those words in the creed.",
    accepts: [
      { t: "catholic", how: "yes", note: "A regional council; the filioque later entered the creed at Rome (by 1014)." },
      { t: "orthodox", how: "no", note: "The Orthodox reject adding the filioque to the creed." },
    ],
  },
  {
    id: "whitby",
    name: "Synod of Whitby",
    kind: "synod",
    year: 664,
    date: "664",
    place: "Whitby, Northumbria (England), at Abbess Hild's monastery",
    calledBy: "King Oswiu of Northumbria.",
    question: "Should the Northumbrian church keep the Irish (Iona) way of dating Easter, or the Roman way?",
    outcome: "The king chose the Roman reckoning, and Northumbria followed Roman custom. The historian Bede tells the story.",
    accepts: [
      { t: "catholic", how: "yes", note: "A local synod, remembered as part of English church history." },
      { t: "protestant", how: "some", note: "Remembered by Anglicans as part of their history." },
    ],
  },
  {
    id: "constantinople-3",
    name: "Third Council of Constantinople",
    kind: "council",
    year: 680,
    date: "680 to 681",
    place: "Constantinople",
    calledBy: "Emperor Constantine IV.",
    question: "Does Christ have one will (monothelitism) or two, divine and human?",
    outcome: "Two wills and two energies, the human will freely following the divine. Earlier leaders, among them Pope Honorius I, were condemned for supporting the one-will teaching.",
    accepts: [
      { t: "catholic", how: "yes", note: "The 6th ecumenical council." },
      { t: "orthodox", how: "yes", note: "The 6th ecumenical council." },
      { t: "protestant", how: "some", note: "Its teaching on Christ's two wills is widely held; its authority is not." },
    ],
  },
  {
    id: "trullo",
    name: "Council in Trullo (Quinisext)",
    kind: "council",
    year: 692,
    date: "692",
    place: "Constantinople, in the domed hall (trullus) of the palace",
    calledBy: "Emperor Justinian II.",
    question: "Church discipline: the 5th and 6th councils had made no canons.",
    outcome: "102 canons on clergy, worship and church life, including married priests (bishops celibate). Some canons criticized Roman customs.",
    accepts: [
      { t: "orthodox", how: "yes", note: "Its canons count as part of the 5th and 6th councils' work." },
      { t: "catholic", how: "some", note: "Not received as a whole; later popes accepted only canons that did not contradict Roman practice." },
    ],
  },
  {
    id: "nicaea-2",
    name: "Second Council of Nicaea",
    kind: "council",
    year: 787,
    date: "787",
    place: "Nicaea",
    calledBy: "Empress Irene, regent for her son Constantine VI.",
    question: "May Christians make and honor icons, against the iconoclasts?",
    outcome: "Yes. Icons may be venerated (proskynesis), which is not the worship (latreia) due to God alone; the honor passes to the one shown.",
    accepts: [
      { t: "catholic", how: "yes", note: "The 7th ecumenical council." },
      { t: "orthodox", how: "yes", note: "The 7th and last ecumenical council; the restoration of icons in 843 is kept each year as the Triumph of Orthodoxy." },
      { t: "protestant", how: "some", note: "Lutherans keep images in churches but not veneration; Reformed churches generally reject it." },
    ],
  },
  {
    id: "photian",
    name: "The councils of Constantinople, 869 and 879",
    kind: "council",
    year: 869,
    date: "869 to 870, and 879 to 880",
    place: "Constantinople",
    calledBy: "Emperor Basil I with papal legates, in both.",
    question: "Who was the rightful patriarch of Constantinople, Ignatius or Photius?",
    outcome: "The first council deposed Photius; the second, ten years later, restored him and set aside the first.",
    accepts: [
      { t: "catholic", how: "yes", note: "Catholics count the council of 869 to 870 as the 8th ecumenical council." },
      { t: "orthodox", how: "some", note: "The council of 879 to 880 is honored, and some Orthodox call it the 8th ecumenical council." },
    ],
  },
  {
    id: "schism-1054",
    name: "The excommunications of 1054",
    kind: "event",
    year: 1054,
    date: "1054 (lifted in 1965)",
    place: "Constantinople, Hagia Sophia",
    calledBy: "Papal legates led by Cardinal Humbert, and Patriarch Michael Cerularius.",
    question: "Disputes over the pope's authority, the filioque and church customs.",
    outcome: "The legates and the patriarch excommunicated each other. Historians see the break between East and West as a slow parting, with 1054 as its best-known date. On December 7, 1965, Pope Paul VI and Patriarch Athenagoras lifted the excommunications.",
    accepts: [
      { t: "catholic", how: "some", note: "Lifted in 1965; full communion is not restored." },
      { t: "orthodox", how: "some", note: "Lifted in 1965; full communion is not restored." },
    ],
  },

  /* ---------------- the Middle Ages ---------------- */
  {
    id: "lateran-4",
    name: "Fourth Lateran Council",
    kind: "council",
    year: 1215,
    date: "1215",
    place: "The Lateran, Rome",
    calledBy: "Pope Innocent III.",
    question: "Reform of the church, the faith against the Cathars, and a new crusade.",
    outcome: "It used the word \"transubstantiated\" for the bread and wine of the Eucharist, required every Catholic to confess and receive communion at least once a year, and passed 71 canons, among them rules forcing Jews and Muslims to wear distinct dress.",
    accepts: [{ t: "catholic", how: "yes", note: "The 12th ecumenical council." }],
  },
  {
    id: "lyon-2",
    name: "Second Council of Lyon",
    kind: "council",
    year: 1274,
    date: "1274",
    place: "Lyon, France",
    calledBy: "Pope Gregory X.",
    question: "Reunion with the Greek church, and a crusade.",
    outcome: "Envoys of Emperor Michael VIII accepted union with Rome, and the council taught that the Spirit proceeds from the Father and the Son \"as from one principle\". The union was rejected in the East and ended within a few years.",
    accepts: [
      { t: "catholic", how: "yes", note: "The 14th ecumenical council." },
      { t: "orthodox", how: "no", note: "Not received." },
    ],
  },
  {
    id: "constance",
    name: "Council of Constance",
    kind: "council",
    year: 1414,
    date: "1414 to 1418",
    place: "Constance (Konstanz), Germany",
    calledBy: "Antipope John XXIII, urged by Emperor Sigismund; its acts are counted from when Pope Gregory XII authorized it.",
    question: "Three men claimed to be pope (the Western Schism). How to end it, and what of the teachings of John Wyclif and Jan Hus?",
    outcome: "The schism ended with the election of Pope Martin V in 1417. Jan Hus was condemned and burned in 1415.",
    accepts: [
      { t: "catholic", how: "yes", note: "The 16th ecumenical council (its decrees on councils above popes were not accepted)." },
      { t: "protestant", how: "no", note: "Protestants honor Hus as a forerunner of the Reformation." },
    ],
  },
  {
    id: "florence",
    name: "Council of Florence (Basel-Ferrara-Florence)",
    kind: "council",
    year: 1431,
    date: "1431 to 1449",
    place: "Basel, then Ferrara and Florence",
    calledBy: "Pope Martin V summoned it; Pope Eugene IV moved it to Italy.",
    question: "Reunion with the Greek church, and later with the Armenian, Coptic and other Eastern churches.",
    outcome: "A union with the Greeks was signed in 1439 (Laetentur Caeli), and decrees of union with Armenians (1439) and Copts (1442) followed. The unions did not last in the East.",
    accepts: [
      { t: "catholic", how: "yes", note: "The 17th ecumenical council." },
      { t: "orthodox", how: "no", note: "The union was rejected by a synod in Constantinople in 1484." },
      { t: "oriental", how: "no", note: "The unions were not received." },
    ],
  },

  /* ---------------- the Reformations ---------------- */
  {
    id: "schleitheim",
    name: "The Schleitheim Confession",
    kind: "confession",
    year: 1527,
    date: "1527",
    place: "Schleitheim, Switzerland",
    calledBy: "A gathering of the Swiss Brethren; Michael Sattler is held to be its author.",
    question: "What do the Anabaptist churches hold in common?",
    outcome: "Seven articles: baptism of believers, church discipline, the Lord's Supper, separation from the world, pastors, refusing the sword, and refusing oaths.",
    accepts: [{ t: "protestant", how: "some", note: "Honored by Anabaptist churches (Mennonites, Amish, Hutterites, Brethren)." }],
  },
  {
    id: "augsburg",
    name: "The Augsburg Confession",
    kind: "confession",
    year: 1530,
    date: "1530",
    place: "Augsburg, at the imperial diet",
    calledBy: "Written by Philip Melanchthon and presented to Emperor Charles V on June 25, 1530, by the Lutheran princes and cities.",
    question: "What do the Lutheran churches teach, and which abuses do they reject?",
    outcome: "Twenty-eight articles, with justification by faith at the center (Article 4). It became the chief Lutheran confession, part of the Book of Concord (1580).",
    accepts: [{ t: "protestant", how: "yes", note: "The founding confession of Lutheran churches." }],
    excerpt: {
      text: "Also they teach that men cannot be justified before God by their own strength, merits, or works, but are freely justified for Christ's sake, through faith, when they believe that they are received into favor, and that their sins are forgiven for Christ's sake.",
      source: "Augsburg Confession, Article 4, Triglot Concordia (1921)",
    },
  },
  {
    id: "trent",
    name: "Council of Trent",
    kind: "council",
    year: 1545,
    date: "1545 to 1563",
    place: "Trent (Trento), Italy",
    calledBy: "Pope Paul III; closed under Pope Pius IV.",
    question: "The Protestant Reformers' teachings, and reform within the Catholic Church.",
    outcome: "It set the canon of Scripture (with the deuterocanonical books), taught that Scripture and tradition are received together, defined justification (1547), the seven sacraments and the Mass, and ordered seminaries for priests.",
    accepts: [
      { t: "catholic", how: "yes", note: "The 19th ecumenical council." },
      { t: "protestant", how: "no", note: "Not received; the 1999 Joint Declaration says some of its condemnations do not apply to the Lutheran teaching set out there." },
    ],
  },
  {
    id: "thirty-nine",
    name: "The Thirty-nine Articles",
    kind: "confession",
    year: 1563,
    date: "1563 (in English, 1571)",
    place: "England",
    calledBy: "The Convocation of the Church of England, under Queen Elizabeth I.",
    question: "What does the Church of England hold, between Rome and the other Reformation churches?",
    outcome: "Thirty-nine short articles on the creeds, Scripture, justification, the sacraments and church order, printed in the Book of Common Prayer.",
    accepts: [{ t: "protestant", how: "some", note: "Anglican; how binding they are differs from province to province." }],
    excerpt: {
      text: "We are accounted righteous before God, only for the merit of our Lord and Saviour Jesus Christ by Faith, and not for our own works or deservings.",
      source: "Article 11, Book of Common Prayer (1662)",
    },
  },
  {
    id: "heidelberg",
    name: "The Heidelberg Catechism",
    kind: "confession",
    year: 1563,
    date: "1563",
    place: "Heidelberg, the Palatinate (Germany)",
    calledBy: "Elector Frederick III; written mainly by Zacharias Ursinus.",
    question: "How to teach the faith simply, in questions and answers, for young people and churches.",
    outcome: "129 questions in three parts (our misery, our deliverance, our thankfulness), arranged for Sundays through the year.",
    accepts: [{ t: "protestant", how: "some", note: "One of the \"Three Forms of Unity\" of Reformed churches, with the Belgic Confession and the Canons of Dort." }],
    excerpt: {
      text: "What is thy only comfort in life and in death? That I, with body and soul, both in life and in death, am not my own, but belong to my faithful Saviour Jesus Christ.",
      source: "Question 1, from Schaff, The Creeds of Christendom (1877)",
    },
  },
  {
    id: "dort",
    name: "Synod of Dort",
    kind: "synod",
    year: 1618,
    date: "1618 to 1619",
    place: "Dordrecht, the Netherlands",
    calledBy: "The States General of the Dutch Republic, with delegates from Reformed churches abroad.",
    question: "The Remonstrants (followers of Jacobus Arminius) on election, the reach of Christ's death, grace and perseverance.",
    outcome: "The Canons of Dort answered in five heads of doctrine. The Remonstrant ministers were removed. A later English mnemonic, TULIP, sums up the five points.",
    accepts: [
      { t: "protestant", how: "some", note: "Reformed churches hold it; Arminian traditions (Methodists, many Baptists and Pentecostals) do not." },
    ],
  },
  {
    id: "westminster",
    name: "The Westminster Assembly",
    kind: "synod",
    year: 1643,
    date: "1643 to 1653",
    place: "Westminster Abbey, London",
    calledBy: "The English Parliament, during the civil war; Scottish commissioners took part.",
    question: "A common confession, catechism, worship and church order for England, Scotland and Ireland.",
    outcome: "The Westminster Confession of Faith (1646) and the Larger and Shorter Catechisms (1647). The Church of Scotland adopted them; England did not keep them after 1660.",
    accepts: [
      { t: "protestant", how: "some", note: "Presbyterian churches; adapted by Congregationalists (Savoy, 1658) and Particular Baptists (1689)." },
    ],
    excerpt: {
      text: "What is the chief end of man? Man's chief end is to glorify God, and to enjoy him for ever.",
      source: "The Westminster Shorter Catechism (1647), question 1",
    },
  },
  {
    id: "jerusalem-1672",
    name: "Synod of Jerusalem and the Confession of Dositheus",
    kind: "synod",
    year: 1672,
    date: "1672",
    place: "Jerusalem (meeting at Bethlehem)",
    calledBy: "Patriarch Dositheos II of Jerusalem.",
    question: "A confession printed under the name of Patriarch Cyril Lucaris (1629) taught Reformed views. What do the Orthodox teach?",
    outcome: "Eighteen decrees and four questions on Scripture, grace, the sacraments and the change of the bread and wine, and the deuterocanonical books as Scripture.",
    accepts: [{ t: "orthodox", how: "some", note: "Widely respected; how much weight it carries is discussed among Orthodox theologians." }],
  },

  /* ---------------- modern ---------------- */
  {
    id: "vatican-1",
    name: "First Vatican Council",
    kind: "council",
    year: 1869,
    date: "1869 to 1870",
    place: "St. Peter's Basilica, Rome",
    calledBy: "Pope Pius IX.",
    question: "Faith and reason, and the authority of the pope.",
    outcome: "Dei Filius on faith and reason; Pastor Aeternus on papal primacy and infallibility when the pope defines a teaching on faith or morals ex cathedra. The council broke off when Italian troops took Rome in 1870. Some who rejected it formed the Old Catholic churches.",
    accepts: [
      { t: "catholic", how: "yes", note: "The 20th ecumenical council." },
      { t: "orthodox", how: "no", note: "Not received." },
      { t: "protestant", how: "no", note: "Not received." },
    ],
  },
  {
    id: "barmen",
    name: "The Barmen Declaration",
    kind: "confession",
    year: 1934,
    date: "1934",
    place: "Barmen (Wuppertal), Germany",
    calledBy: "The first synod of the Confessing Church, Lutheran, Reformed and United together; Karl Barth was its main drafter.",
    question: "May the church take its message from the state and the Nazi movement, as the \"German Christians\" taught?",
    outcome: "Six theses: Jesus Christ, as Scripture attests him, is the one Word of God the church must hear and obey; no other powers or events are a source of its message.",
    accepts: [{ t: "protestant", how: "some", note: "In the confessions of some Reformed and United churches, among them the Presbyterian Church (U.S.A.)." }],
  },
  {
    id: "vatican-2",
    name: "Second Vatican Council",
    kind: "council",
    year: 1962,
    date: "1962 to 1965",
    place: "St. Peter's Basilica, Rome",
    calledBy: "Pope John XXIII; closed under Pope Paul VI. Observers from other churches attended.",
    question: "How the church speaks to the modern world (aggiornamento), its worship, its own nature and its relations with other Christians and other religions.",
    outcome: "Sixteen documents: Mass in the people's own languages, the church as the people of God, Scripture and tradition, ecumenism, religious freedom, and a new word on Jews and other faiths (Nostra Aetate).",
    accepts: [
      { t: "catholic", how: "yes", note: "The 21st ecumenical council." },
      { t: "orthodox", how: "no", note: "Not received; Orthodox observers attended." },
      { t: "protestant", how: "no", note: "Not received; Protestant observers attended." },
    ],
  },
  {
    id: "lausanne",
    name: "The Lausanne Covenant",
    kind: "declaration",
    year: 1974,
    date: "1974",
    place: "Lausanne, Switzerland",
    calledBy: "The International Congress on World Evangelization, convened by Billy Graham; John Stott chaired the drafting.",
    question: "What do evangelicals share on mission, and how do evangelism and social responsibility belong together?",
    outcome: "Fifteen sections on God's purpose, Scripture, Christ, evangelism, social responsibility, the church and culture.",
    accepts: [{ t: "protestant", how: "some", note: "Signed by many evangelical leaders; the basis of the Lausanne Movement." }],
  },
  {
    id: "chambesy",
    name: "Eastern and Oriental Orthodox agreed statements",
    kind: "declaration",
    year: 1989,
    date: "1989 and 1990",
    place: "Anba Bishoy Monastery (Egypt) and Chambésy (Switzerland)",
    calledBy: "The joint theological commission of the two Orthodox families.",
    question: "After 1,500 years, do they share the same faith in Christ despite Chalcedon?",
    outcome: "The commission said both families have kept the same faith in Christ in different words, and proposed lifting old condemnations. The churches have not yet put this fully into effect.",
    accepts: [
      { t: "orthodox", how: "some", note: "Agreed by the commission; not yet received by every church." },
      { t: "oriental", how: "some", note: "Agreed by the commission; not yet received by every church." },
    ],
  },
  {
    id: "christological-1994",
    name: "Common Christological Declaration",
    kind: "declaration",
    year: 1994,
    date: "November 11, 1994",
    place: "Rome",
    calledBy: "Pope John Paul II and Catholicos-Patriarch Mar Dinkha IV of the Assyrian Church of the East.",
    question: "After the split over Ephesus in 431, do the two churches confess the same Christ?",
    outcome: "Yes: both confess Christ true God and true man in one person. Each recognizes the other's words for Mary: \"Mother of God\" for Catholics, and \"the Mother of Christ our God and Saviour\" in the Assyrian tradition.",
    accepts: [
      { t: "catholic", how: "yes", note: "Signed by the pope." },
      { t: "east", how: "yes", note: "Signed by the Catholicos-Patriarch." },
    ],
  },
  {
    id: "jddj",
    name: "Joint Declaration on the Doctrine of Justification",
    kind: "declaration",
    year: 1999,
    date: "October 31, 1999",
    place: "Augsburg, Germany",
    calledBy: "The Lutheran World Federation and the Catholic Church (Pontifical Council for Promoting Christian Unity).",
    question: "Do Lutherans and Catholics still divide over how a sinner is made right with God?",
    outcome: "A shared statement that sinners are accepted by God by grace alone, through faith in Christ's saving work, not because of any merit of their own, with differences of emphasis that remain. It says the 16th-century condemnations do not apply to the teaching each side sets out there.",
    accepts: [
      { t: "catholic", how: "yes", note: "Signed in 1999." },
      { t: "protestant", how: "some", note: "Lutheran World Federation 1999; later affirmed by the World Methodist Council (2006), the Anglican Consultative Council (2016) and the World Communion of Reformed Churches (2017)." },
    ],
    note: "The declarations from 1934 on are not in the public domain, so they are summed up here rather than quoted.",
  },
  {
    id: "nicaea-1700",
    name: "Nicaea at 1,700 years",
    kind: "event",
    year: 2025,
    date: "2025",
    place: "Iznik (Nicaea), Turkey, and churches worldwide",
    calledBy: "Many churches together; Pope Leo XIV and Ecumenical Patriarch Bartholomew marked the anniversary together in Turkey in November 2025.",
    question: "How to mark the creed most Christians share.",
    outcome: "Services, statements and study across the churches, and renewed talk of a common date for Easter (Eastern and Western Easter fell on the same day in 2025).",
    accepts: [
      { t: "catholic", how: "yes", note: "Took part." },
      { t: "orthodox", how: "yes", note: "Took part." },
      { t: "protestant", how: "some", note: "Many churches took part." },
    ],
  },
];

/** In date order. */
export const ENTRIES_BY_DATE = [...ENTRIES].sort((a, b) => a.year - b.year);

/** The numbered ecumenical councils, as each tradition counts them, for the side panel. */
export const COUNTS: { t: Trad; text: string }[] = [
  { t: "catholic", text: "21 ecumenical councils, from Nicaea (325) to Vatican II (1962 to 1965)." },
  { t: "orthodox", text: "7 ecumenical councils, from Nicaea (325) to Nicaea II (787); some add the council of 879 to 880 as the 8th." },
  { t: "oriental", text: "3 ecumenical councils: Nicaea, Constantinople and Ephesus." },
  { t: "east", text: "Nicaea and Constantinople I, and its own synods of the Persian church (from 410), rather than the later councils of the Roman Empire." },
  { t: "protestant", text: "No council counted as infallible; most Lutheran, Reformed and Anglican churches accept the teaching of the first four (some six) as agreeing with Scripture." },
];
