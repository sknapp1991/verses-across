/**
 * Covenants: deep research for the private lab (my brother, Nov 30: "Covenant deep research. Example Covenant of
 * Abraham, circumcision, etc. Across all covenantal orders and decrees old to new testament. Also anything else you
 * suggest."). Read by src/components/covenants-view.tsx.
 *
 * A reference is a short string: "gen 15", "exo 19-24", "gen 9:8-17", "neh 9:38-10:39", or "q 2:40" for the Qur'an.
 * Book ids are the site's own (data/catalog.json). Every reference was checked against the KJV (and Pickthall for the
 * Qur'an) on disk on Nov 30. Views are attributed ("in Jewish tradition", "many Christian interpreters"), never ranked.
 */
import { readHref, type BookRef } from "./catalog";

export type Ref = string;
/** A line of text with the passages it leans on. */
export type Line = { t: string; refs?: Ref[] };
export type View = { who: string; t: string; refs?: Ref[] };

export type Covenant = {
  id: string;
  name: string;
  /** One line for the timeline, the cards and the picker. */
  short: string;
  era: string;
  parties: string;
  promises: Line[];
  obligations: Line[];
  /** Conditional or unconditional, and where readers disagree. */
  conditional: string;
  sign: Line;
  ceremony: Line;
  passages: { ref: Ref; note: string }[];
  /** One verse quoted on the card, exactly as the KJV has it. */
  keyVerse: Ref;
  renewed: Line[];
  jewish: View[];
  christian: View[];
  islamic?: View[];
  /** Ids of the covenants this one builds on (drawn on the timeline). */
  buildsOn: string[];
  debated?: boolean;
};

/* ---------------- references ---------------- */

const ABBR: Record<string, string> = {
  gen: "Gen", exo: "Ex", lev: "Lev", num: "Num", deu: "Deut", jos: "Josh", "1sa": "1 Sam", "2sa": "2 Sam", "1ki": "1 Kgs",
  "2ki": "2 Kgs", "2ch": "2 Chr", ezr: "Ezra", neh: "Neh", psa: "Ps", pro: "Prov", isa: "Isa", jer: "Jer", ezk: "Ezek", hos: "Hos",
  zec: "Zech", mal: "Mal", mat: "Matt", mrk: "Mark", luk: "Luke", act: "Acts", rom: "Rom", "1co": "1 Cor", "2co": "2 Cor",
  gal: "Gal", eph: "Eph", col: "Col", heb: "Heb", "1pe": "1 Pet", rev: "Rev", q: "Qur'an",
};

export type Parsed = { book: string; work: "bible" | "quran"; chapter: number; verse?: number; endChapter?: number; endVerse?: number };

/** "neh 9:38-10:39" → its parts; null if it isn't one. */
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

/** "Neh 9:38-10:39", "Qur'an 2:40". */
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

/* ---------------- the covenants ---------------- */

export const COVENANTS: Covenant[] = [
  {
    id: "creation",
    name: "Creation (Adamic)",
    short: "God and the first humans in the garden: life, work, one command. Whether to call it a covenant is debated.",
    era: "Primeval history (Gen 1-3)",
    debated: true,
    parties: "God and Adam (and, through him, humanity). Some also speak of a covenant with creation itself: day and night.",
    promises: [
      { t: "Life, fruitfulness and dominion over the earth.", refs: ["gen 1:28-30"] },
      { t: "The garden's food freely given, with one tree withheld.", refs: ["gen 2:16-17"] },
      { t: "After the fall, a promise that the woman's seed will crush the serpent's head (many Christians call this the first gospel).", refs: ["gen 3:15"] },
    ],
    obligations: [{ t: "Tend and keep the garden; do not eat of the tree of the knowledge of good and evil.", refs: ["gen 2:15-17"] }],
    conditional: "Genesis 1-3 never uses the word 'covenant'. Readers who see one here usually read it as conditional (\"in the day that thou eatest thereof thou shalt surely die\"). Others see only a command, not a covenant.",
    sign: { t: "No sign is named. Some Reformed writers point to the tree of life as a sign or seal; this is an interpretation, not a text." },
    ceremony: { t: "None is described." },
    passages: [
      { ref: "gen 2:15-17", note: "The one command." },
      { ref: "hos 6:7", note: "\"They like men have transgressed the covenant\": the Hebrew can be read \"like Adam\", \"like men\", or \"at Adam\" (a place, Josh 3:16)." },
      { ref: "jer 33:20-25", note: "\"My covenant of the day, and my covenant of the night\": God's faithfulness to creation as a covenant." },
      { ref: "gen 3:15", note: "The promise after the fall." },
    ],
    keyVerse: "jer 33:20",
    renewed: [{ t: "Many readers see creation's order restated to Noah after the flood: seedtime and harvest, day and night.", refs: ["gen 8:22", "gen 9:1-3"] }],
    jewish: [
      { who: "Jewish tradition", t: "Generally does not speak of a covenant with Adam. The Talmud does trace some of the commandments later given to Noah back to Adam (Sanhedrin 56b)." },
    ],
    christian: [
      { who: "Covenant (Reformed) theology", t: "Calls it the 'covenant of works' (Westminster Confession 7.2): life promised to Adam on condition of perfect obedience. Later Reformed writers often cite Hos 6:7 as support.", refs: ["hos 6:7"] },
      { who: "Dispensational writers", t: "The Scofield Reference Bible counted an Edenic covenant (before the fall) and an Adamic covenant (after it) as the first two of eight." },
      { who: "Catholic and Orthodox", t: "Usually speak of original holiness and friendship with God rather than a covenant of works; the Catholic Catechism (54-55) describes God inviting the first parents to communion with himself." },
      { who: "Many modern scholars", t: "Read Hos 6:7 as \"at Adam\" (a town) or \"like men\", and so do not find a covenant in Eden." },
    ],
    islamic: [
      { who: "The Qur'an", t: "Speaks directly of a covenant with Adam (20:115: \"We made a covenant of old with Adam, but he forgot\") and of what Muslim tradition calls the primordial covenant with all Adam's children, \"Am I not your Lord?\" (7:172).", refs: ["q 20:115", "q 7:172"] },
    ],
    buildsOn: [],
  },
  {
    id: "noah",
    name: "Noahic",
    short: "God with Noah, his seed and every living creature: never again a flood to destroy the earth.",
    era: "Primeval history (Gen 6-9)",
    parties: "God with Noah, his descendants and \"every living creature\": the widest covenant in the Bible.",
    promises: [
      { t: "Before the flood: \"with thee will I establish my covenant\", and Noah's household is kept.", refs: ["gen 6:18"] },
      { t: "Never again a flood to destroy all flesh; the seasons will not cease.", refs: ["gen 9:11", "gen 8:22"] },
    ],
    obligations: [
      { t: "Be fruitful and multiply; eat no flesh with its lifeblood; the value of human life, made in God's image.", refs: ["gen 9:1-7"] },
    ],
    conditional: "The promise itself is widely read as unconditional and permanent (\"for perpetual generations\"). The commands of Gen 9:1-7 sit beside it; readers differ on whether they are terms of the covenant or simply its setting.",
    sign: { t: "The rainbow (\"my bow in the cloud\"), a reminder for God himself: \"I will look upon it, that I may remember\".", refs: ["gen 9:12-17"] },
    ceremony: { t: "Noah's burnt offering just before (Gen 8:20-21); the covenant is God's own declaration.", refs: ["gen 8:20-21"] },
    passages: [
      { ref: "gen 6:18", note: "The first time 'covenant' appears in the Bible." },
      { ref: "gen 9:8-17", note: "The covenant and its sign." },
      { ref: "isa 54:9-10", note: "\"As I have sworn that the waters of Noah should no more go over the earth\": the promise used as a picture of God's covenant of peace." },
    ],
    keyVerse: "gen 9:13",
    renewed: [{ t: "Isaiah uses it as the pattern for a covenant that will not be removed.", refs: ["isa 54:9-10"] }],
    jewish: [
      { who: "Jewish tradition", t: "The seven Noahide laws (Talmud, Sanhedrin 56a) are binding on all humanity; Maimonides taught that the righteous of the nations who keep them, as commanded by God, have a share in the world to come. On seeing a rainbow a blessing is said for God \"who remembers the covenant\"." },
    ],
    christian: [
      { who: "Many Christian interpreters", t: "See a covenant of preservation or 'common grace': God keeps the world going so that redemption can unfold." },
      { who: "Catholic Catechism (56-58)", t: "Calls it the covenant with Noah that \"remains in force during the times of the Gentiles\"." },
      { who: "Dispensational writers", t: "Link it to the start of human government (Gen 9:6)." },
    ],
    islamic: [
      { who: "The Qur'an", t: "Tells Noah's story at length (suras 11 and 71) and names him among the prophets from whom God took \"a solemn covenant\" (33:7). It has no rainbow sign.", refs: ["q 33:7"] },
    ],
    buildsOn: ["creation"],
  },
  {
    id: "abraham",
    name: "Abrahamic",
    short: "God with Abraham and his seed: land, descendants, blessing for all nations. Sealed by an oath and by circumcision.",
    era: "The patriarchs (traditionally c. 2000-1700 BC)",
    parties: "God with Abram (renamed Abraham) and his seed, passed on through Isaac and Jacob.",
    promises: [
      { t: "A great nation, a great name, blessing, and \"in thee shall all families of the earth be blessed\".", refs: ["gen 12:1-3"] },
      { t: "The land, \"from the river of Egypt unto the great river\", and seed as the stars.", refs: ["gen 15:5", "gen 15:18-21"] },
      { t: "\"A father of many nations\"; kings from him; \"to be a God unto thee, and to thy seed after thee\".", refs: ["gen 17:4-8"] },
      { t: "Sworn by God himself after Mount Moriah.", refs: ["gen 22:15-18"] },
      { t: "For Ishmael, Abraham's son by Hagar: \"I will multiply thy seed exceedingly\" (to Hagar); \"I have blessed him ... twelve princes shall he beget, and I will make him a great nation\"; \"because he is thy seed\". Yet: \"But my covenant will I establish with Isaac\".", refs: ["gen 16:10-11", "gen 17:20-21", "gen 21:13", "gen 21:18"] },
    ],
    obligations: [
      { t: "Go to the land; \"walk before me, and be thou perfect\"; circumcise every male on the eighth day.", refs: ["gen 12:1", "gen 17:1", "gen 17:9-14"] },
    ],
    conditional: "In Gen 15 only God (the smoking furnace and burning lamp) passes between the pieces, which many read as a one-sided, unconditional promise. Yet Gen 17 adds circumcision (the uncircumcised is \"cut off\"), and Gen 22:18 and 26:5 tie the blessing to Abraham's obedience. Dispensational writers stress the unconditional side; covenant theologians and many Catholic and Orthodox writers hold both together: grace given, faith and obedience expected.",
    sign: { t: "Circumcision, \"a token of the covenant betwixt me and you\", on the eighth day.", refs: ["gen 17:11-12"] },
    ceremony: { t: "Cutting: a heifer, a she-goat and a ram cut in two, with birds, and \"a smoking furnace, and a burning lamp that passed between those pieces\". Then the new names, Abraham and Sarah, and the oath \"By myself have I sworn\".", refs: ["gen 15:9-17", "gen 17:5", "gen 17:15", "gen 22:16"] },
    passages: [
      { ref: "gen 12:1-3", note: "The call and the threefold promise." },
      { ref: "gen 15", note: "The covenant between the pieces." },
      { ref: "gen 17", note: "Circumcision and the new names." },
      { ref: "gen 17:18-26", note: "\"O that Ishmael might live before thee!\" Ishmael is blessed, and circumcised at thirteen on the same day as Abraham." },
      { ref: "gen 21:9-21", note: "Hagar and Ishmael sent away; God hears the lad and promises a great nation." },
      { ref: "gen 22:15-18", note: "The oath after the binding of Isaac." },
      { ref: "gen 25:9", note: "Isaac and Ishmael bury Abraham together." },
      { ref: "gen 25:12-18", note: "Ishmael's twelve princes, as promised." },
      { ref: "gen 26:3-5", note: "Reaffirmed to Isaac." },
      { ref: "gen 28:13-15", note: "Reaffirmed to Jacob at Bethel." },
      { ref: "psa 105:8-11", note: "Abraham, Isaac, Jacob, Israel: one \"everlasting covenant\"." },
    ],
    keyVerse: "gen 15:18",
    renewed: [
      { t: "Passed to Isaac and then Jacob (Gen 17:19-21); Ishmael, also circumcised and blessed, receives his own promise of a great nation.", refs: ["gen 17:19-21", "gen 26:3-5", "gen 28:13-15"] },
      { t: "God \"remembered his covenant with Abraham\" in Egypt, which leads to the Exodus.", refs: ["exo 2:24", "exo 6:4-8"] },
      { t: "In the New Testament: Zacharias sings of \"the oath which he sware to our father Abraham\"; Paul calls believers Abraham's seed.", refs: ["luk 1:72-73", "gal 3:29"] },
    ],
    jewish: [
      { who: "Jewish tradition", t: "Circumcision is simply called brit (\"covenant\"): brit milah on the eighth day. A chair is set for Elijah, linked with \"the messenger of the covenant\" (Mal 3:1). The binding of Isaac (the Akedah) is read on Rosh Hashanah.", refs: ["mal 3:1"] },
      { who: "Jewish tradition on Ishmael", t: "Later Jewish tradition remembers Ishmael as the ancestor of the Arab peoples. The Talmud (Bava Batra 16b) reads \"his sons Isaac and Ishmael buried him\" (Gen 25:9), with Ishmael letting Isaac go first, as a sign that Ishmael repented in Abraham's lifetime.", refs: ["gen 25:9"] },
    ],
    christian: [
      { who: "Many Christian interpreters", t: "Follow Paul: Abraham is \"the father of all them that believe\", and circumcision was a seal of the faith he already had.", refs: ["rom 4:11", "gal 3:7-9"] },
      { who: "Covenant (Reformed) theology", t: "Sees one covenant of grace; baptism takes circumcision's place as the sign (Col 2:11-12), which is part of the case for baptising infants.", refs: ["col 2:11-12"] },
      { who: "Dispensational writers", t: "Stress that the land promise to Abraham's physical descendants is unconditional and still to be fulfilled." },
      { who: "Catholic and Orthodox", t: "See the promise fulfilled in Christ and the Church; the Orthodox calendar keeps the Circumcision of Christ on 1 January." },
      { who: "Paul's allegory", t: "Galatians reads Hagar and Sarah as \"the two covenants\", Ishmael born \"after the flesh\" and Isaac \"by promise\". Many interpreters stress that this is an allegory about two ways of relating to God, not a verdict on any people; Genesis itself has God hear Ishmael and bless him.", refs: ["gal 4:22-31", "gen 21:17", "gen 17:20"] },
    ],
    islamic: [
      { who: "The Qur'an", t: "God tests Abraham, makes him a leader for mankind, and says \"My covenant includeth not wrongdoers\" (2:124); then God lays a charge ('ahd) on Abraham and Ishmael to purify the House (2:125).", refs: ["q 2:124", "q 2:125"] },
      { who: "Ishmael (Isma'il) in the Qur'an", t: "A prophet and messenger, \"a keeper of his promise\" (19:54). He raises the foundations of the House with Abraham, who prays for \"of our seed a nation submissive unto Thee\" (2:127-128). The son in the sacrifice story (37:101-107) is not named; most Muslim scholars hold it was Ishmael, one reason being that Isaac's birth is announced afterwards (37:112), though some early scholars said Isaac. Muslim tradition traces the Prophet Muhammad's descent through Ishmael.", refs: ["q 19:54", "q 2:127-128", "q 37:101-107", "q 37:112"] },
      { who: "Muslim practice", t: "Circumcision is widely practised and traced to Abraham in the hadith; several schools of law hold it obligatory, others strongly recommended. The Qur'an itself does not mention it." },
    ],
    buildsOn: ["noah"],
  },
  {
    id: "sinai",
    name: "Mosaic (Sinai)",
    short: "God with Israel at Sinai: \"ye shall be a peculiar treasure unto me\" if Israel keeps the covenant. Sealed with blood, renewed in Moab.",
    era: "The Exodus (13th or 15th century BC; the date is debated)",
    parties: "God with the nation of Israel, through Moses; in Deuteronomy, also \"with him that is not here with us this day\" (later generations).",
    promises: [
      { t: "\"A peculiar treasure unto me above all people\", \"a kingdom of priests, and an holy nation\".", refs: ["exo 19:5-6"] },
      { t: "God's dwelling among them: \"I will walk among you, and will be your God, and ye shall be my people\".", refs: ["lev 26:11-12"] },
      { t: "Blessing in the land for faithfulness.", refs: ["deu 28:1-14"] },
    ],
    obligations: [
      { t: "The Ten Words and the Book of the Covenant (Ex 20-23); in all, the commandments, statutes and judgments of the Torah.", refs: ["exo 20:1-17", "exo 34:27-28"] },
    ],
    conditional: "Clearly framed with conditions: \"if ye will obey my voice indeed\" and the blessings and curses of Lev 26 and Deut 28. Yet it also promises that God will remember the covenant even after exile (Lev 26:44-45). Readers differ on how the conditions relate to grace: some Reformed writers saw it as a republication of the covenant of works; most covenant theologians see it as an administration of the covenant of grace.",
    sign: { t: "The Sabbath: \"a sign between me and you throughout your generations\", \"a perpetual covenant\".", refs: ["exo 31:13-17"] },
    ceremony: { t: "An altar and twelve pillars; Moses reads the book of the covenant, the people answer \"All that the LORD hath said will we do\", and he sprinkles them with \"the blood of the covenant\". Then the elders \"saw God, and did eat and drink\".", refs: ["exo 24:4-8", "exo 24:11"] },
    passages: [
      { ref: "exo 19-24", note: "The covenant at Sinai, from arrival to the meal on the mountain." },
      { ref: "exo 24:8", note: "\"Behold the blood of the covenant\"." },
      { ref: "exo 31:13-17", note: "The Sabbath as its sign." },
      { ref: "exo 34:27-28", note: "Renewed after the golden calf: \"the words of the covenant, the ten commandments\"." },
      { ref: "deu 29:1", note: "A covenant in the land of Moab \"beside the covenant which he made with them in Horeb\"." },
      { ref: "deu 5:2-3", note: "\"The LORD made not this covenant with our fathers, but with us, even us, who are all of us here alive this day\"." },
    ],
    keyVerse: "exo 24:8",
    renewed: [
      { t: "After the golden calf, new tablets.", refs: ["exo 34:1", "exo 34:10", "exo 34:27-28"] },
      { t: "Deuteronomy: the whole covenant restated to the new generation on the plains of Moab (dispensational writers often call Deut 29-30 the 'Palestinian' or land covenant).", refs: ["deu 29:1", "deu 29:12-15", "deu 30:1-5"] },
      { t: "At Mount Ebal and at Shechem under Joshua, and in the later renewals below.", refs: ["jos 8:30-35", "jos 24:25"] },
    ],
    jewish: [
      { who: "Jewish tradition", t: "The heart of the relationship: the Torah, counted by the Talmud as 613 commandments (Makkot 23b). Shavuot celebrates its giving. Ex 31:16-17 (\"V'shamru\") is sung on the Sabbath. The covenant binds every generation, since \"him that is not here with us this day\" was taken to include all future Jews.", refs: ["deu 29:14-15"] },
    ],
    christian: [
      { who: "Covenant (Reformed) theology", t: "One covenant of grace \"differently administered\" under law and gospel (Westminster Confession 7.5-6); the moral law continues, the ceremonial is fulfilled in Christ." },
      { who: "Lutheran tradition", t: "Reads it through the distinction between law and gospel: the law shows sin, the gospel gives Christ. Baptism and the Lord's Supper are treated as the new covenant's signs, God's promise given in water, bread and wine." },
      { who: "Dispensational writers", t: "See the Mosaic dispensation as ended at the cross; the church is not under the Mosaic law." },
      { who: "Catholic Catechism (121)", t: "\"The Old Covenant has never been revoked\" (a phrase also used by John Paul II in 1980)." },
      { who: "Orthodox writers", t: "Often follow Gal 3:24: the law as a tutor (paidagogos) leading to Christ.", refs: ["gal 3:24"] },
    ],
    islamic: [
      { who: "The Qur'an", t: "Repeatedly recalls a covenant (mithaq) taken from the Children of Israel, with the Mount raised above them (2:63, 2:93, 4:154), commands to worship God alone and do good (2:83-84), and \"Transgress not the Sabbath\" within \"a firm covenant\" (4:154). 2:40: \"fulfil your (part of the) covenant, I shall fulfil My (part of the) covenant\".", refs: ["q 2:40", "q 2:63", "q 2:83-84", "q 4:154", "q 5:12-13"] },
    ],
    buildsOn: ["abraham"],
  },
  {
    id: "priestly",
    name: "Priestly (Phinehas and Levi)",
    short: "God with Aaron's line and the Levites: a lasting priesthood, \"a covenant of salt\" and \"a covenant of peace\".",
    era: "The wilderness (Num 18, 25), recalled by the prophets",
    parties: "God with Aaron and his sons, the tribe of Levi, and Phinehas son of Eleazar and his seed.",
    promises: [
      { t: "The holy offerings as the priests' portion \"by a statute for ever: it is a covenant of salt for ever\".", refs: ["num 18:19"] },
      { t: "To Phinehas: \"my covenant of peace\", \"the covenant of an everlasting priesthood\".", refs: ["num 25:12-13"] },
      { t: "With Levi: \"my covenant was with him of life and peace\".", refs: ["mal 2:4-5"] },
    ],
    obligations: [
      { t: "Guard the sanctuary, teach true law, walk \"in peace and equity\".", refs: ["num 18:5-7", "mal 2:6-7"] },
    ],
    conditional: "Given for faithfulness (Phinehas was \"zealous for his God\"), and Malachi rebukes priests who \"have corrupted the covenant of Levi\" (Mal 2:8). Jeremiah sets it beside the Davidic covenant as unbreakable as day and night (Jer 33:20-21). So it is read as both a gift kept by God and a trust that priests can betray.",
    sign: { t: "Salt: \"the salt of the covenant of thy God\" on every offering.", refs: ["lev 2:13"] },
    ceremony: { t: "Granted after Phinehas' act at Baal-peor; the priests' ordination (Ex 29, Lev 8) is its setting.", refs: ["num 25:7-13"] },
    passages: [
      { ref: "num 25:10-13", note: "Phinehas: the covenant of peace." },
      { ref: "num 18:19", note: "A covenant of salt for ever." },
      { ref: "2ch 13:5", note: "The kingdom given to David \"by a covenant of salt\"." },
      { ref: "mal 2:4-8", note: "The covenant with Levi, and how it was corrupted." },
      { ref: "jer 33:20-22", note: "The Levites' covenant set beside David's." },
      { ref: "neh 13:29", note: "\"The covenant of the priesthood, and of the Levites\"." },
    ],
    keyVerse: "num 25:12",
    renewed: [{ t: "Restored after the exile under Nehemiah, who prays against those who defiled it.", refs: ["neh 13:29-30"] }],
    jewish: [
      { who: "Jewish tradition", t: "Kohanim (descendants of Aaron) still give the priestly blessing (Num 6:24-26) in the synagogue. Salting bread at the table is often linked to the altar's salt. Some midrashic traditions identify Phinehas with Elijah.", refs: ["num 6:24-26"] },
    ],
    christian: [
      { who: "Many Christian interpreters", t: "Follow Hebrews: Jesus is a priest \"after the order of Melchisedec\", not of Levi, so the priesthood changes.", refs: ["heb 7:11-17"] },
      { who: "Protestant traditions", t: "Stress the priesthood of all believers.", refs: ["1pe 2:9"] },
      { who: "Catholic and Orthodox", t: "Teach a ministerial priesthood sharing in Christ's one priesthood, alongside the common priesthood of the baptised." },
    ],
    islamic: [{ who: "The Qur'an", t: "Honours Aaron (Harun) as Moses' helper (20:29-32) and a prophet (19:53), but has no hereditary priesthood.", refs: ["q 20:29-32", "q 19:53"] }],
    buildsOn: ["sinai"],
  },
  {
    id: "david",
    name: "Davidic",
    short: "God with David: a house, a throne and a kingdom established for ever, and a son who will build God's house.",
    era: "The monarchy (c. 1000 BC)",
    parties: "God with David and his seed (\"thy seed after thee\"), on behalf of Israel.",
    promises: [
      { t: "A great name, a place for Israel, rest from enemies, and a house (a dynasty) for David.", refs: ["2sa 7:8-11"] },
      { t: "A son who will build the temple; \"I will be his father, and he shall be my son\"; the throne established for ever.", refs: ["2sa 7:12-16"] },
    ],
    obligations: [
      { t: "The king and his sons are to keep God's covenant and testimony; sin brings \"the rod of men\" but not the loss of God's mercy.", refs: ["2sa 7:14-15", "psa 132:12", "1ki 2:4"] },
    ],
    conditional: "2 Sam 7 and Ps 89 stress that God's mercy will not depart (\"My covenant will I not break\"). Ps 132:12 (\"If thy children will keep my covenant\") and 1 Kgs 2:4 add a condition. Many readers hold both: individual kings can be punished, while the promise to the line stands. Psalm 89 itself ends in lament when the line seems to fall.",
    sign: { t: "No sign is named. Some point to the temple, others to the line of kings itself, or to salt (2 Chr 13:5).", refs: ["2ch 13:5"] },
    ceremony: { t: "Spoken through Nathan the prophet, and called an oath: \"I have sworn unto David my servant\".", refs: ["2sa 7:4-5", "psa 89:3-4"] },
    passages: [
      { ref: "2sa 7:8-16", note: "Nathan's oracle." },
      { ref: "2sa 23:5", note: "David's last words: \"an everlasting covenant, ordered in all things, and sure\"." },
      { ref: "psa 89:3-4", note: "\"I have made a covenant with my chosen\"." },
      { ref: "psa 89:28-37", note: "\"My covenant will I not break\"." },
      { ref: "psa 132:11-12", note: "\"The LORD hath sworn in truth unto David\"." },
      { ref: "jer 33:17-21", note: "\"David shall never want a man to sit upon the throne\"." },
      { ref: "isa 55:3", note: "\"The sure mercies of David\"." },
    ],
    keyVerse: "2sa 7:16",
    renewed: [
      { t: "Promised again after the fall of the kingdom.", refs: ["jer 33:14-26", "ezk 37:24-26"] },
      { t: "In the New Testament: Jesus given \"the throne of his father David\"; Peter at Pentecost.", refs: ["luk 1:32-33", "act 2:30"] },
    ],
    jewish: [
      { who: "Jewish tradition", t: "The root of messianic hope: a king of David's line. The daily Amidah prays for \"the branch of David\", and Maimonides' twelfth principle of faith is belief in the Messiah's coming." },
    ],
    christian: [
      { who: "Most Christian traditions", t: "See it fulfilled in Jesus, \"the son of David\", reigning now.", refs: ["act 2:30"] },
      { who: "Dispensational writers", t: "Expect a literal future reign of Christ on David's throne in Jerusalem during a millennial kingdom." },
    ],
    islamic: [
      { who: "The Qur'an", t: "Honours David (Dawud) as a prophet given the Psalms (Zabur, 4:163) and a viceroy (khalifa) on earth (38:26). It has no covenant of a lasting dynasty.", refs: ["q 4:163", "q 38:26"] },
    ],
    buildsOn: ["abraham", "sinai"],
  },
  {
    id: "new",
    name: "New Covenant",
    short: "\"I will put my law in their inward parts, and write it in their hearts\": promised by the prophets, sealed (Christians say) in Jesus' blood.",
    era: "Promised by the prophets (c. 600 BC); in the New Testament, the Last Supper (c. AD 30)",
    parties: "In Jeremiah: God with \"the house of Israel, and with the house of Judah\". In Isaiah the servant is \"a light of the Gentiles\". The New Testament applies it to all who belong to Christ.",
    promises: [
      { t: "The law written on the heart; all shall know the LORD; sins remembered no more.", refs: ["jer 31:31-34"] },
      { t: "A new heart and a new spirit; God's Spirit within.", refs: ["ezk 36:26-27"] },
      { t: "\"A covenant of peace ... an everlasting covenant\", with God's sanctuary among them.", refs: ["ezk 37:26"] },
      { t: "God's Spirit and words never departing from the mouth of his people.", refs: ["isa 59:21"] },
    ],
    obligations: [
      { t: "In Jeremiah and Ezekiel the obedience itself is God's gift (\"cause you to walk in my statutes\"); in the New Testament, faith in Christ and remembering him at his table.", refs: ["ezk 36:27", "1co 11:25"] },
    ],
    conditional: "Usually read as God's unconditional work (\"I will\" again and again). Readers differ on who it is for: Jewish tradition reads it as Israel's renewed covenant; Christian traditions see the church sharing in it, and they differ on how it relates to Israel (see below).",
    sign: { t: "In Christian practice, the bread and the cup: \"This cup is the new testament in my blood\". Many traditions also see baptism as a covenant sign.", refs: ["luk 22:19-20", "1co 11:23-26"] },
    ceremony: { t: "A meal and blood: the Last Supper at Passover, then the cross. Hebrews compares it with Moses' sprinkling of blood at Sinai.", refs: ["luk 22:20", "heb 9:18-22", "heb 12:24"] },
    passages: [
      { ref: "jer 31:31-34", note: "The promise, quoted in full in Hebrews 8." },
      { ref: "ezk 36:26-27", note: "A new heart and a new spirit." },
      { ref: "ezk 37:26", note: "\"A covenant of peace\"." },
      { ref: "isa 42:6", note: "The servant given \"for a covenant of the people\"." },
      { ref: "isa 49:8", note: "\"In an acceptable time have I heard thee\" (quoted in 2 Cor 6:2)." },
      { ref: "isa 55:3", note: "\"An everlasting covenant ... the sure mercies of David\"." },
      { ref: "isa 59:21", note: "\"This is my covenant with them\"." },
      { ref: "luk 22:20", note: "The cup." },
      { ref: "1co 11:25", note: "\"This do ye ... in remembrance of me\"." },
      { ref: "2co 3:6", note: "\"Ministers of the new testament; not of the letter, but of the spirit\"." },
      { ref: "heb 8:6-13", note: "\"A better covenant\"; Jer 31 quoted." },
      { ref: "heb 9:15-22", note: "The mediator, the testament and the blood." },
      { ref: "heb 12:24", note: "\"Jesus the mediator of the new covenant\"." },
    ],
    keyVerse: "jer 31:33",
    renewed: [
      { t: "The Christian scriptures take their name from it: \"New Testament\" is \"new covenant\" (diatheke). Every Lord's Supper or Eucharist recalls it.", refs: ["2co 3:14"] },
      { t: "Hebrews looks to \"the blood of the everlasting covenant\".", refs: ["heb 13:20"] },
    ],
    jewish: [
      { who: "Jewish tradition", t: "Reads Jer 31 as the Sinai covenant renewed with Israel and Judah, the Torah written on the heart in the messianic age: a renewal, not a replacement. Its words \"the house of Israel, and ... the house of Judah\" are taken at face value." },
    ],
    christian: [
      { who: "Covenant (Reformed) theology", t: "The fullest administration of the one covenant of grace, now open to all nations." },
      { who: "Dispensational writers", t: "Stress that it was made with Israel and Judah and will be fulfilled to them; the church shares its spiritual blessings now (progressive dispensationalists see it as already begun)." },
      { who: "Catholic and Orthodox", t: "The Eucharist is the new covenant meal, Christ's sacrifice made present. Since Vatican II's Nostra Aetate (1965), the Catholic Church teaches that the Jewish people are not rejected by God, a view many other churches now share." },
    ],
    islamic: [
      { who: "The Qur'an", t: "Has no 'new covenant' as such. It speaks of a covenant God took from the prophets to believe and help a messenger who confirms what they have (3:81), and of a covenant with \"those who say: Lo! we are Christians\" (5:14).", refs: ["q 3:81", "q 5:14"] },
    ],
    buildsOn: ["abraham", "sinai", "david"],
  },
];

/* ---------------- renewals and decrees ---------------- */

export type Moment = { name: string; ref: Ref; t: string; more?: Ref[] };

export const RENEWALS: Moment[] = [
  { name: "Moab", ref: "deu 29:1", t: "Moses restates the covenant to the new generation before they cross the Jordan.", more: ["deu 29:10-15"] },
  { name: "Mount Ebal", ref: "jos 8:30-35", t: "Joshua builds an altar, writes the law on stones and reads the blessings and curses." },
  { name: "Shechem", ref: "jos 24:25", t: "\"Choose you this day whom ye will serve\"; Joshua makes a covenant, writes it, and sets up a great stone as witness.", more: ["jos 24:15", "jos 24:26-27"] },
  { name: "Jehoiada", ref: "2ki 11:17", t: "After Athaliah's reign, the priest makes a covenant \"that they should be the LORD's people\", and between king and people." },
  { name: "Asa", ref: "2ch 15:12", t: "Judah enters \"into a covenant to seek the LORD God of their fathers with all their heart\". (My suggestion: not on the original list.)" },
  { name: "Hezekiah", ref: "2ch 29:10", t: "\"It is in mine heart to make a covenant with the LORD God of Israel\": the temple cleansed and reopened." },
  { name: "Josiah", ref: "2ki 23:3", t: "The book of the covenant found in the temple and read to all; the king and people stand to the covenant." },
  { name: "Zedekiah", ref: "jer 34:8-18", t: "A covenant to free Hebrew slaves, cut by walking between a calf's halves, then broken. Jeremiah's judgment recalls the cutting rite. (A warning, not a renewal.)" },
  { name: "Ezra", ref: "ezr 10:3", t: "After the return, the people covenant to put away foreign marriages \"according to the law\"." },
  { name: "Nehemiah", ref: "neh 9:38-10:39", t: "\"We make a sure covenant, and write it\": sealed by leaders, with an oath and a curse to keep the law, the Sabbath, and the temple's offerings. (Neh 9:38 is 10:1 in Hebrew Bibles.)", more: ["neh 10:29"] },
];

export const HUMAN: Moment[] = [
  { name: "Abraham and Abimelech", ref: "gen 21:27", t: "Seven ewe lambs as witness over a well: Beersheba, the well of the oath.", more: ["gen 21:28-32"] },
  { name: "Isaac and Abimelech", ref: "gen 26:28-31", t: "An oath, a feast, and peace. (My suggestion.)" },
  { name: "Jacob and Laban", ref: "gen 31:44", t: "A heap of stones and a pillar as witness, a meal on the heap, and \"The LORD watch between me and thee\" (Mizpah).", more: ["gen 31:45-54"] },
  { name: "Joshua and the Gibeonites", ref: "jos 9:15", t: "An oath kept even after it turned out to have been gained by a trick. (My suggestion.)", more: ["jos 9:19-20"] },
  { name: "Jonathan and David", ref: "1sa 18:3", t: "\"He loved him as his own soul\"; Jonathan gives his robe, sword and bow. Renewed with his house, and kept by David with kindness to Mephibosheth.", more: ["1sa 18:4", "1sa 20:16", "1sa 20:42", "2sa 9:7"] },
  { name: "Solomon and Hiram", ref: "1ki 5:12", t: "A treaty between two kings. (My suggestion.)" },
  { name: "Marriage", ref: "mal 2:14", t: "\"The wife of thy covenant\"; Proverbs and Ezekiel use the same word. (My suggestion.)", more: ["pro 2:17", "ezk 16:8"] },
];

/* ---------------- comparative panels ---------------- */

export type Row = { name: string; t: string; refs: Ref[] };

export const SIGNS: Row[] = [
  { name: "The rainbow", t: "Noah: for every living creature; God says he will look on it and remember.", refs: ["gen 9:12-17"] },
  { name: "Circumcision", t: "Abraham: in the flesh, on the eighth day. Later the prophets and Paul speak of circumcision of the heart.", refs: ["gen 17:11", "deu 10:16", "deu 30:6", "rom 2:28-29"] },
  { name: "The Sabbath", t: "Sinai: a weekly sign \"that ye may know that I am the LORD that doth sanctify you\".", refs: ["exo 31:13", "exo 31:16-17", "ezk 20:12"] },
  { name: "Salt", t: "The priests (and David's kingdom): salt does not spoil, so a covenant of salt lasts.", refs: ["lev 2:13", "num 18:19", "2ch 13:5"] },
  { name: "Bread and cup", t: "The new covenant, at Jesus' last Passover meal: \"this do in remembrance of me\".", refs: ["luk 22:19-20", "1co 11:23-26"] },
];

export const MAKING: Row[] = [
  { name: "Cutting (karat berit)", t: "Hebrew says you \"cut\" a covenant. Animals were cut in two and the parties passed between: in effect, \"may this happen to me if I break it\". In Gen 15 only God passes through.", refs: ["gen 15:9-18", "jer 34:18-20"] },
  { name: "Oaths", t: "Sworn promises; God \"because he could swear by no greater, he sware by himself\".", refs: ["gen 22:16", "gen 26:3", "psa 89:3", "heb 6:13-18"] },
  { name: "Blood", t: "Half on the altar, half on the people at Sinai; \"the blood of thy covenant\" in Zechariah; the cup in Jesus' blood.", refs: ["exo 24:6-8", "zec 9:11", "mat 26:28", "heb 9:18-22"] },
  { name: "Meals", t: "Eating together seals peace: the elders on Sinai, Isaac with Abimelech, Jacob with Laban, the Last Supper.", refs: ["exo 24:11", "gen 26:30", "gen 31:54", "luk 22:20"] },
  { name: "Witnesses and memorials", t: "Stones, heaps, written copies, even heaven and earth called to witness.", refs: ["gen 31:48", "jos 24:26-27", "deu 30:19", "deu 31:26"] },
  { name: "Names", t: "New names mark a new relationship: Abram to Abraham, Sarai to Sarah, Jacob to Israel.", refs: ["gen 17:5", "gen 17:15", "gen 32:28"] },
];

export const TREATY = {
  intro:
    "In 1954 the scholar George E. Mendenhall compared the Sinai covenant with Hittite treaties of the 14th and 13th centuries BC between a great king (the suzerain) and a lesser one (the vassal). Building on that, Meredith Kline (Treaty of the Great King, 1963) read Deuteronomy as a whole as a treaty document. Others, notably Moshe Weinfeld, found closer parallels in later Neo-Assyrian treaties such as Esarhaddon's (672 BC), especially for Deuteronomy's curses. Scholars still debate the dating and how close the match is: many see the Bible using a familiar treaty shape to describe God and his people, differing on what that says about when Deuteronomy was written; others doubt the parallel is that close.",
  parts: [
    { name: "Preamble", treaty: "\"Thus says the great king ...\": who is speaking.", bible: "\"These be the words which Moses spake\"; \"I am the LORD thy God\".", refs: ["deu 1:1-5", "exo 20:2"] },
    { name: "Historical prologue", treaty: "What the great king has done for the vassal.", bible: "The journey from Horeb; \"which have brought thee out of the land of Egypt\".", refs: ["deu 1:6-8", "exo 20:2"] },
    { name: "Stipulations", treaty: "Loyalty first, then specific duties.", bible: "Love God with all your heart (Deut 5-11), then the detailed laws (Deut 12-26); the Ten Words.", refs: ["deu 6:4-5", "deu 12:1", "exo 20:3-17"] },
    { name: "Deposit and public reading", treaty: "A copy kept in the temple of the gods and read aloud regularly.", bible: "The tablets in the ark; the law beside the ark; read to all Israel every seventh year.", refs: ["deu 10:1-5", "deu 31:9-13", "deu 31:24-26"] },
    { name: "Witnesses", treaty: "Lists of gods called as witnesses.", bible: "Heaven and earth called to record; a song as witness; a stone at Shechem.", refs: ["deu 30:19", "deu 31:19", "deu 32:1", "jos 24:27"] },
    { name: "Blessings and curses", treaty: "What follows loyalty and betrayal.", bible: "The ceremony at Ebal and Gerizim; the blessings and curses of Deuteronomy 28 and Leviticus 26.", refs: ["deu 27:11-13", "deu 28:1-2", "deu 28:15", "lev 26:3-4", "lev 26:14-16"] },
  ],
  note: "Joshua 24 shows much of the same shape in miniature: who speaks (24:2), history (24:2-13), the demand (24:14-15), witnesses (24:22, 24:27) and a written record (24:26).",
};

/* ---------------- words ---------------- */

export type Word = { word: string; script: string; translit: string; strong?: string; count?: number; means: string; t: string; refs: Ref[] };

export const WORDS: Word[] = [
  { word: "berit", script: "בְּרִית", translit: "bᵉrîyth", strong: "H1285", count: 284, means: "covenant", t: "The main word. The KJV also renders it \"league\" and \"confederacy\". Its root is debated: \"to bind\", \"to cut\", or \"to eat\" have all been suggested.", refs: ["gen 6:18", "gen 17:7", "jer 31:31"] },
  { word: "karat berit", script: "כָּרַת בְּרִית", translit: "kârath bᵉrîyth", strong: "H3772", count: 289, means: "cut a covenant", t: "The usual phrase for making one. Karat alone means to cut, cut off, or destroy, which is also the warning: the one who breaks it is \"cut off\".", refs: ["gen 15:18", "gen 17:14", "jer 34:18"] },
  { word: "hesed", script: "חֶסֶד", translit: "chêçêd", strong: "H2617", count: 247, means: "covenant loyalty, steadfast love", t: "The faithful love that keeps a covenant. The KJV often says \"mercy\" or \"lovingkindness\"; it pairs it with covenant again and again: \"which keepeth covenant and mercy\".", refs: ["deu 7:9", "1sa 20:14-15", "psa 89:28", "neh 1:5"] },
  { word: "'ot", script: "אוֹת", translit: "ʼôwth", strong: "H226", count: 79, means: "sign, token", t: "The word for the rainbow, circumcision and the Sabbath. The Arabic cognate aya means both \"sign\" and a verse of the Qur'an.", refs: ["gen 9:12", "gen 17:11", "exo 31:13"] },
  { word: "shevu'ah", script: "שְׁבוּעָה", translit: "shᵉbûwʻâh", strong: "H7621", count: 30, means: "oath", t: "A sworn promise. The verb shava (H7650) is close to sheva, \"seven\", as in Beersheba, \"well of the oath\" or \"well of seven\".", refs: ["gen 26:3", "deu 7:8", "psa 105:9", "neh 10:29"] },
  { word: "alah", script: "אָלָה", translit: "ʼâlâh", strong: "H423", count: 36, means: "oath with a curse", t: "The self-curse taken on with a covenant. (My suggestion.) Abimelech asks for one; Moab's covenant is made \"and ... his oath\".", refs: ["gen 26:28", "deu 29:12", "neh 10:29"] },
  { word: "diatheke", script: "διαθήκη", translit: "diathḗkē", strong: "G1242", count: 33, means: "covenant, testament (will)", t: "The Greek Old Testament's word for berit, and the New Testament's. In ordinary Greek it meant a will, and Hebrews plays on both senses; the KJV renders it both \"covenant\" and \"testament\". Many scholars note that the Greek Old Testament's translators passed over syntheke, the usual word for an agreement between parties.", refs: ["heb 8:8", "heb 9:16-17", "luk 22:20", "gal 3:15"] },
];

export const ARABIC: { word: string; script: string; t: string; refs: Ref[] }[] = [
  { word: "mithaq", script: "مِيثَاق", t: "A binding covenant (root w-th-q, \"to bind fast\"): the covenant taken from Israel and the prophets; Muslim tradition also uses it for the pledge of Adam's children in 7:172, though the verse does not use the word.", refs: ["q 2:83", "q 7:172", "q 33:7"] },
  { word: "'ahd", script: "عَهْد", t: "A pledge or covenant: \"I shall fulfil My (part of the) covenant\", and God's covenant that does not include wrongdoers.", refs: ["q 2:40", "q 2:124", "q 20:115"] },
];

/* ---------------- the New Testament letters ---------------- */

export const LETTERS: Line[] = [
  { t: "Galatians 3: a covenant once confirmed cannot be cancelled by the law that came 430 years later; the promise was to Abraham \"and to thy seed, which is Christ\".", refs: ["gal 3:15-18"] },
  { t: "Galatians 4: Hagar and Sarah as an allegory of \"the two covenants\", Sinai in bondage and Jerusalem above that is free.", refs: ["gal 4:21-31"] },
  { t: "Romans 9: to Israel belong \"the adoption, and the glory, and the covenants, and the giving of the law\".", refs: ["rom 9:4"] },
  { t: "Romans 11: \"this is my covenant unto them, when I shall take away their sins\", in the passage on all Israel being saved.", refs: ["rom 11:26-27"] },
  { t: "Ephesians 2: Gentiles were once \"strangers from the covenants of promise\", now brought near. (My suggestion.)", refs: ["eph 2:12-13"] },
  { t: "2 Corinthians 3: the letter and the spirit; \"the reading of the old testament\".", refs: ["2co 3:6", "2co 3:14"] },
  { t: "Hebrews 8-10: a better covenant on better promises, the first called \"old\", the will that needs a death, and Jer 31 quoted twice.", refs: ["heb 8:6-13", "heb 9:15-17", "heb 10:16-17"] },
  { t: "Acts: Peter tells his hearers they are \"the children ... of the covenant\" made with Abraham; Stephen recalls \"the covenant of circumcision\". (My suggestion.)", refs: ["act 3:25", "act 7:8"] },
];

/** One thread through them all (my suggestion): the covenant formula, and God remembering. */
export const THREADS: Row[] = [
  { name: "\"I will be your God, and ye shall be my people\"", t: "The covenant formula runs from the Exodus to the last chapters of the Bible.", refs: ["exo 6:7", "lev 26:12", "jer 7:23", "jer 31:33", "ezk 36:28", "2co 6:16", "rev 21:3"] },
  { name: "God remembers", t: "Again and again the turning point is that God remembers his covenant.", refs: ["gen 9:15", "exo 2:24", "lev 26:42", "psa 105:8", "luk 1:72"] },
];

export const QUESTIONS: string[] = [
  "In Genesis 15 only God passes between the pieces. What does it say that \"a deep sleep fell upon Abram\" (15:12) while the covenant was made?",
  "The rainbow is a sign for God to remember (Gen 9:16). Why might a covenant need a sign for both sides?",
  "Is the Sinai covenant about earning God's favour, or about living in a favour already given? Read Ex 19:4-6 and 20:2 before the commandments.",
  "Phinehas, Levi and David all receive \"for ever\" promises that later seem broken. How do Jeremiah 33 and Psalm 89 handle that tension?",
  "Jeremiah says the new covenant is \"not according to\" the one at Sinai. What exactly is different: the law, or where it is written?",
  "Why do you think blood and meals keep appearing when covenants are made?",
  "Hesed is the love that keeps a covenant. Where have you seen loyalty like that between people?",
  "The Qur'an speaks of a covenant with all Adam's children (7:172). How does that compare with Noah's covenant with every living creature?",
];
