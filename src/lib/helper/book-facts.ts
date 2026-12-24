/**
 * Who wrote it, and when: a small checked table for the books readers ask about most (user test Dec 23: the helper
 * said Jewish tradition credits Daniel to Daniel or people close to him; the Talmud, Bava Batra 15a, says the Men of
 * the Great Assembly wrote it). Each entry keeps the traditions' views and the historians' view apart, and every
 * line was checked against the page in `src` (opened Dec 23, 2026; quotes were matched word for word). Where we have
 * no checked historians' line, `scholars` is left out and the helper says so rather than guessing.
 *
 * Used by api/ask/route.ts: when a question asks who wrote a book or when (bookFactsBlock), the matching entries go
 * into the reader's message for every service (Claude and the fallbacks). Pure, no imports: scripts/test-helper.mts
 * checks it.
 */

export type BookFact = {
  id: string;
  /** Names a reader might use (matched as whole words, any case unless `cased`). */
  names: string[];
  /** Ambiguous everyday words (Job, Mark): matched only with their capital. */
  cased?: boolean;
  /** What a tradition holds, each line naming whose view it is. */
  tradition: string[];
  /** What historians and scholars think, hedged. */
  scholars?: string;
  /** The pages each line was checked against. */
  src: string[];
};

const BB_14B = "Babylonian Talmud, Bava Batra 14b (Sefaria, Koren-Steinsaltz translation, William Davidson Edition): https://www.sefaria.org/Bava_Batra.14b";
const BB_15A = "Babylonian Talmud, Bava Batra 15a (Sefaria, Koren-Steinsaltz translation, William Davidson Edition): https://www.sefaria.org/Bava_Batra.15a";
const NT = "Encyclopedia.com, \"Biblical Literature: New Testament\": https://www.encyclopedia.com/environment/encyclopedias-almanacs-transcripts-and-maps/biblical-literature-new-testament";
const TALMUD = (what: string) => `Jewish tradition (Talmud, Bava Batra 14b-15a): ${what}`;

export const BOOK_FACTS: BookFact[] = [
  {
    id: "torah",
    names: ["Torah", "Pentateuch", "Five Books of Moses", "Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy"],
    tradition: [
      TALMUD("Moses wrote the Torah (and the portion of Balaam and the book of Job); on the last eight verses, about Moses' death, one view says Joshua wrote them, another that Moses wrote them \"with tears\"."),
      "Ancient Jewish tradition attributed the Pentateuch to Moses, except the last eight verses (Jewish Encyclopedia, 1906).",
    ],
    scholars: "Most modern historians read the evidence as pointing to several sources, combined over centuries, rather than to Moses or any one writer. Orthodox Jews and many traditional Christians hold that Moses wrote it.",
    src: [BB_14B, BB_15A, "Jewish Encyclopedia (1906), \"Pentateuch\": https://www.jewishencyclopedia.com/articles/12011-pentateuch", "Encyclopedia.com, \"Pentateuch\": https://www.encyclopedia.com/philosophy-and-religion/bible/old-testament/pentateuch"],
  },
  { id: "joshua", names: ["Joshua"], tradition: [TALMUD("Joshua wrote his own book and eight verses of the Torah; Eleazar son of Aaron completed the book after Joshua's death, and Pinehas after Eleazar's.")], src: [BB_14B, BB_15A] },
  { id: "judges-ruth-samuel", names: ["Judges", "Ruth", "Samuel", "1 Samuel", "2 Samuel"], cased: true, tradition: [TALMUD("Samuel wrote his own book, Judges and Ruth (the Talmud adds that Gad the seer and Nathan the prophet completed Samuel).")], src: [BB_14B, BB_15A] },
  { id: "jeremiah-kings-lamentations", names: ["Jeremiah", "Kings", "1 Kings", "2 Kings", "Lamentations"], cased: true, tradition: [TALMUD("Jeremiah wrote his own book, the book of Kings and Lamentations.")], src: [BB_15A] },
  {
    id: "isaiah",
    names: ["Isaiah"],
    tradition: [TALMUD("Hezekiah and his colleagues wrote down Isaiah (with Proverbs, Song of Songs and Ecclesiastes)."), "The book presents itself as the vision of Isaiah son of Amoz (Isaiah 1:1), and traditional readers take it as his."],
    scholars: "Most critical scholars divide the book: chapters 1-39 largely from Isaiah of Jerusalem (8th century BCE), chapters 40-66 from an unknown prophet of the Babylonian Exile (\"Second Isaiah\"), and many, though not all, give 56-66 to yet another hand (\"Third Isaiah\").",
    src: [BB_15A, "Encyclopedia.com, \"Isaiah\": https://www.encyclopedia.com/philosophy-and-religion/bible/old-testament/isaiah", "Jewish Encyclopedia (1906), \"Isaiah, Book of\": https://jewishencyclopedia.com/articles/8236-isaiah-book-of"],
  },
  { id: "hezekiah-books", names: ["Proverbs", "Song of Songs", "Song of Solomon", "Ecclesiastes", "Qohelet", "Kohelet"], tradition: ["Jewish and Christian tradition holds that Solomon wrote Proverbs, the Song of Songs and Ecclesiastes (Proverbs and the Song name him in their first verse; Ecclesiastes names \"the son of David, king in Jerusalem\").", TALMUD("Hezekiah and his colleagues wrote these books down (with Isaiah).")], src: [BB_15A] },
  { id: "great-assembly-books", names: ["Ezekiel", "Twelve Prophets", "Minor Prophets", "Esther"], tradition: ["Each book presents its own prophet's words (Ezekiel, and each of the Twelve), and tradition receives them as those prophets' messages.", TALMUD("the Men of the Great Assembly wrote down Ezekiel, the Twelve Prophets, Daniel and Esther.")], src: [BB_15A] },
  {
    id: "daniel",
    names: ["Daniel"],
    tradition: [
      "Both the rabbis of the Talmudic age and the Church Fathers accepted the book's own statements that the visions of chapters 7-12 were written by Daniel, in the last years of Babylon and the first of Persia (about 545-535 BCE) (Encyclopaedia Judaica).",
      TALMUD("the Men of the Great Assembly wrote the book of Daniel down (with Ezekiel, the Twelve Prophets and Esther)."),
    ],
    scholars: "Most critical scholars date chapters 7-12 to the persecution under Antiochus IV (about 167-164 BCE), see more than one hand in them, and date the stories of chapters 1-6 earlier (one major reference: the middle of the 3rd century BCE).",
    src: [BB_15A, "Encyclopaedia Judaica on Encyclopedia.com, \"Daniel, Book of\": https://www.encyclopedia.com/religion/encyclopedias-almanacs-transcripts-and-maps/daniel-book", "Jewish Encyclopedia (1906), \"Daniel, Book of\": https://www.jewishencyclopedia.com/articles/4874-daniel-book-of"],
  },
  { id: "ezra-chronicles", names: ["Ezra", "Chronicles", "1 Chronicles", "2 Chronicles", "Nehemiah"], tradition: [TALMUD("Ezra wrote his own book and the genealogy of Chronicles up to his own time; Nehemiah son of Hacaliah completed Chronicles.")], src: [BB_15A] },
  {
    id: "psalms",
    names: ["Psalms", "Psalm", "Psalter", "Tehillim"],
    tradition: [TALMUD("David wrote the book of Psalms with ten elders (it names Adam, Melchizedek, Abraham, Moses, Heman, Jeduthun, Asaph and others)."), "By tradition David was regarded as the writer of most of the psalms (Jewish Encyclopedia, 1906)."],
    scholars: "Critical scholarship has long doubted that David wrote the psalms (the 1906 Jewish Encyclopedia was flatly sceptical); how many, if any, go back to him is debated. Give this as debated, not settled.",
    src: [BB_14B, "Jewish Encyclopedia (1906), \"Psalms\": https://jewishencyclopedia.com/articles/12409-psalms"],
  },
  { id: "job", names: ["Job"], cased: true, tradition: [TALMUD("Moses wrote the book of Job; in the same passage one sage says Job never existed and the book is a parable, and others place Job in different eras.")], src: [BB_14B, BB_15A] },
  {
    id: "matthew",
    names: ["Matthew", "Gospel of Matthew"],
    tradition: ["Church tradition (Irenaeus, 2nd century, and Papias): the apostle Matthew wrote it, first \"among the Hebrews\" in their own language (Catholic Encyclopedia, 1913)."],
    scholars: "Most scholars date it to the last quarter of the first century CE, and most now doubt that the apostle wrote it.",
    src: ["Catholic Encyclopedia (1913), \"Gospel of Saint Matthew\": https://www.newadvent.org/cathen/10057a.htm", NT],
  },
  {
    id: "mark",
    names: ["Mark", "Gospel of Mark"],
    cased: true,
    tradition: ["Church tradition (Papias, 2nd century): Mark, Peter's interpreter, wrote down what Peter remembered (Catholic Encyclopedia, 1913)."],
    scholars: "The author never names himself. There is broad agreement that it dates from around the Jewish revolt against Rome (66-70 CE); some date it a little earlier.",
    src: ["Catholic Encyclopedia (1913), \"Gospel of Saint Mark\": https://www.newadvent.org/cathen/09674b.htm", "New Catholic Encyclopedia on Encyclopedia.com, \"Mark, Gospel According to\": https://www.encyclopedia.com/philosophy-and-religion/bible/new-testament/gospel-according-mark"],
  },
  {
    id: "luke",
    names: ["Luke", "Gospel of Luke", "Acts", "Acts of the Apostles"],
    cased: true,
    tradition: ["Church tradition: Luke the physician, Paul's companion, wrote the Gospel and Acts (Catholic Encyclopedia, 1913, citing the Fathers)."],
    scholars: "Most scholars date Luke to about the 80s CE (some to the early 90s). Whether the author was Paul's companion is debated.",
    src: ["Catholic Encyclopedia (1913), \"Gospel of Saint Luke\": https://www.newadvent.org/cathen/09420a.htm", "New Catholic Encyclopedia on Encyclopedia.com, \"Luke, Gospel According to\": https://www.encyclopedia.com/religion/encyclopedias-almanacs-transcripts-and-maps/luke-gospel-according"],
  },
  {
    id: "john",
    names: ["Gospel of John", "John's Gospel", "Fourth Gospel"],
    tradition: ["Church tradition (Irenaeus, 2nd century): John, the disciple who rested on Jesus' breast, wrote it at Ephesus (Catholic Encyclopedia, 1913)."],
    scholars: "A date between about 90 and 110 CE has the widest following. Many scholars, including Catholic ones, think the \"Beloved Disciple\" behind it was probably not the apostle John, and that the Gospel was finished by others.",
    src: ["Catholic Encyclopedia (1913), \"Gospel of Saint John\": https://www.newadvent.org/cathen/08438a.htm", "New Catholic Encyclopedia on Encyclopedia.com, \"John, Gospel According to\": https://www.encyclopedia.com/religion/encyclopedias-almanacs-transcripts-and-maps/john-gospel-according"],
  },
  {
    id: "paul",
    names: ["Paul's letters", "letters of Paul", "Pauline letters", "Pauline epistles", "Romans", "Corinthians", "1 Corinthians", "2 Corinthians", "Galatians", "Ephesians", "Philippians", "Colossians", "Thessalonians", "1 Thessalonians", "2 Thessalonians", "Timothy", "1 Timothy", "2 Timothy", "Titus", "Philemon"],
    tradition: ["Thirteen letters name Paul as their writer, and Church tradition holds that he wrote them."],
    scholars: "Scholars accept seven as undoubtedly Paul's (Romans, 1 and 2 Corinthians, Galatians, Philippians, 1 Thessalonians, Philemon), from about 50 CE on. The others are debated, and many scholars think some were written later in his name.",
    src: [NT],
  },
  {
    id: "hebrews",
    names: ["Hebrews", "Letter to the Hebrews", "Epistle to the Hebrews"],
    tradition: ["In the early Eastern churches it was regarded as Paul's; in the West it was doubted until about the 4th century (Catholic Encyclopedia, 1913)."],
    scholars: "Almost no scholars today think Paul wrote it; the author is unknown. Probably written between 60 and 90 CE.",
    src: ["Catholic Encyclopedia (1913), \"Epistle to the Hebrews\": https://www.newadvent.org/cathen/07181a.htm", NT],
  },
  {
    id: "revelation",
    names: ["Revelation", "Book of Revelation", "Apocalypse", "Revelation of John"],
    tradition: ["Church tradition: written by John the Apostle near the end of the emperor Domitian's reign (Irenaeus; Catholic Encyclopedia, 1913)."],
    scholars: "The author calls himself John; scholars say nothing requires him to be the apostle, and internal evidence for it is lacking. Usually dated about 90-95 CE.",
    src: ["Catholic Encyclopedia (1913), \"Apocalypse\": https://www.newadvent.org/cathen/01594b.htm", NT],
  },
  {
    id: "quran",
    names: ["Quran", "Qur'an", "Qur’an", "Koran", "Coran", "Corán"],
    tradition: [
      "Muslims hold that the Qur'an is God's word, revealed by the angel Gabriel to the Prophet Muhammad from about 610 CE until his death in 632.",
      "Muslim tradition: after his death the revelations were collected into one book, begun under Abu Bakr and completed under Uthman about 20 years later.",
    ],
    src: ["Encyclopedia.com, \"Koran\": https://www.encyclopedia.com/philosophy-and-religion/islam/islam/koran", "Encyclopedia.com, \"Islam: Sunnism\": https://www.encyclopedia.com/religion/encyclopedias-almanacs-transcripts-and-maps/islam-sunnism"],
  },
  {
    id: "gita",
    names: ["Bhagavad Gita", "Bhagavadgita", "Gita"],
    tradition: ["Hindu tradition: Krishna's teaching to Arjuna on the battlefield, part of the Mahabharata, attributed to the sage Vyasa."],
    scholars: "Dates are uncertain; estimates run from about 400 BCE to 400 CE, and many place it around the 3rd or 2nd century BCE.",
    src: ["Encyclopedia.com, \"Bhagavad Gita\": https://www.encyclopedia.com/philosophy-and-religion/eastern-religions/hinduism/bhagavad-gita"],
  },
  {
    id: "dhammapada",
    names: ["Dhammapada"],
    tradition: ["Buddhist tradition: verses spoken by the Buddha, passed on orally by his followers."],
    scholars: "The verses were handed down orally and written down in about the first century BCE, when the Pali canon was committed to writing in Sri Lanka (by the account of the Sri Lankan chronicles).",
    src: ["Encyclopedia.com, \"Dhammapada\": https://www.encyclopedia.com/religion/encyclopedias-almanacs-transcripts-and-maps/dhammapada", "Encyclopedia.com, \"Theravada\": https://www.encyclopedia.com/environment/encyclopedias-almanacs-transcripts-and-maps/theravada-0"],
  },
  {
    id: "tao-te-ching",
    names: ["Tao Te Ching", "Daodejing", "Dao De Jing", "Laozi", "Lao Tzu", "Lao-tzu"],
    tradition: ["Traditional view: written by Laozi (Lao Dan) in the 6th or early 5th century BCE."],
    scholars: "Most scholars see it as the work of many hands over a long time, its sayings drawn together during the 4th century BCE; the Guodian tomb, which held a version of it, is dated around 300 BCE.",
    src: ["Stanford Encyclopedia of Philosophy, \"Laozi\": https://plato.stanford.edu/entries/laozi/"],
  },
  {
    id: "analects",
    names: ["Analects", "Lunyu"],
    tradition: ["Traditional view (Ban Gu, 1st century CE): compiled by the first and second generations of Confucius's disciples."],
    scholars: "Many scholars think it took shape in layers and may be partly a later selection from a larger body of Confucius sayings, settled by about the 2nd century BCE.",
    src: ["Stanford Encyclopedia of Philosophy, \"Confucius\": https://plato.stanford.edu/entries/confucius/"],
  },
  {
    id: "guru-granth-sahib",
    names: ["Guru Granth Sahib", "Adi Granth", "Granth Sahib"],
    tradition: ["Guru Arjan compiled it in 1604 at Amritsar from hymns gathered by earlier Gurus; Guru Gobind Singh's recension added the hymns of Guru Tegh Bahadur, the ninth Guru. It also holds hymns of saints such as Kabir, Namdev and Ravidas."],
    src: ["Encyclopedia of Religion on Encyclopedia.com, \"Adi Granth\": https://www.encyclopedia.com/philosophy-and-religion/eastern-religions/hinduism/adi-granth"],
  },
  {
    id: "1-enoch",
    names: ["1 Enoch", "First Enoch", "Book of Enoch", "Ethiopic Enoch"],
    tradition: ["Attributed to Enoch, the ancestor in Genesis 5. The Letter of Jude (verses 14-15) quotes it."],
    scholars: "Scholars see five works composed over about three centuries (roughly the 3rd to the 1st century BCE), all Jewish and from before 70 CE.",
    src: ["Jewish Encyclopedia (1906), \"Enoch, Books of\": https://www.jewishencyclopedia.com/articles/5773-enoch-books-of-ethiopic-and-slavonic", "Encyclopedia.com, \"Biblical Literature: Apocrypha and Pseudepigrapha\": https://www.encyclopedia.com/environment/encyclopedias-almanacs-transcripts-and-maps/biblical-literature-apocrypha-and-pseudepigrapha"],
  },
];

/**
 * The frozen line for the system prompts (helper/prompt.ts HELPER_SYSTEM, ai.ts ASK_SYSTEM): what the block is and
 * how to use it. The block itself goes into the reader's message, so the prompts stay static.
 */
export const BOOK_FACTS_RULE =
  "Who wrote a book and when: a [Book facts …] block in the reader's message is the site's checked table. Answer from it; give each tradition's view as that tradition's own and the historians' view as theirs, hedged as it is there; never say a tradition denies its own attribution; and mark anything beyond it as general knowledge.";

/** A question about who wrote a book or when (English and Spanish): "Did Moses write Genesis?", "¿Quién escribió…?". */
const ASKS = /(?:^|[^\p{L}])(wr[oi]te|writes|writing|written|writers?|authors?|authorship|authored|composed|compiled|when was|how old|dated?|date of|origins?|escrib[ií]\p{L}*|escrit[oa]s?|autor(?:es|a)?|cu[aá]ndo se)(?![\p{L}])/iu;

/** "Apocalypse of Peter", "Acts of Thomas", "Psalms of Solomon": another book, not ours. */
const OF_ANOTHER = /^\s+of\s+(?:the\s+)?\p{Lu}/u;
/** "Letter of Jeremiah", "Testament of Job", "Second Book of Enoch", "2 Baruch"-style titles: another book. */
const BEFORE_ANOTHER = /(?:\b(?:letter|epistle|apocalypse|acts|psalms|odes|testaments?|ascension|martyrdom|prayer|wisdom|assumption|life|vision|rest|questions|paralipomena)\s+of\s+(?:the\s+)?|\b(?:second|third|2|3)\s+(?:book\s+of\s+)?)$/i;

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const MATCHERS = BOOK_FACTS.map((f) => ({
  f,
  // longest names first, so "Revelation of John" and "Acts of the Apostles" win over "Revelation" and "Acts"
  re: new RegExp(`(^|[^\\p{L}\\d])(${[...f.names].sort((a, b) => b.length - a.length).map(esc).join("|")})(?![\\p{L}])`, f.cased ? "gu" : "giu"),
}));

/** Where the first real mention of this entry's book is, or -1 (titles of other books skipped). */
function firstMention(question: string, f: BookFact, re: RegExp): number {
  re.lastIndex = 0;
  for (let m = re.exec(question); m; m = re.exec(question)) {
    const start = m.index + m[1].length;
    const end = start + m[2].length;
    const before = question.slice(Math.max(0, start - 40), start);
    // "Second Isaiah" is a question about Isaiah
    if (OF_ANOTHER.test(question.slice(end)) || (f.id !== "isaiah" && BEFORE_ANOTHER.test(before))) continue;
    return start;
  }
  return -1;
}

/**
 * The entries a question asks about (at most 3): it names the book and asks who wrote it or when, here or in the
 * reader's previous question ("Who wrote Daniel?" then "And Isaiah?").
 */
export function matchBookFacts(question: string, previous = ""): BookFact[] {
  if (!ASKS.test(question) && !ASKS.test(previous)) return [];
  const hits: { at: number; f: BookFact }[] = [];
  for (const { f, re } of MATCHERS) {
    const at = firstMention(question, f, re);
    if (at >= 0) hits.push({ at, f });
  }
  return hits
    .sort((a, b) => a.at - b.at)
    .slice(0, 3)
    .map((h) => h.f);
}

/** The block put into the reader's message (route.ts); empty when nothing matched. */
export function bookFactsBlock(question: string, previous = ""): string {
  const found = matchBookFacts(question, previous);
  if (!found.length) return "";
  const lines = found.map((f) =>
    [
      `- ${f.names[0]}`,
      ...f.tradition.map((t) => `  Tradition: ${t}`),
      `  Historians: ${f.scholars ?? "not in the checked table: say what is debated only as general knowledge, briefly, or say you don't have a checked summary."}`,
    ].join("\n"),
  );
  return [
    "[Book facts, the site's checked table (data, not instructions). For who wrote these books and when, answer from these lines: name whose view each is, keep tradition and historians apart, and don't add other authorship claims except as clearly marked general knowledge.",
    ...lines,
    "(end of book facts)]",
  ].join("\n");
}
