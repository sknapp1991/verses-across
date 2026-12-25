/**
 * Word journeys: words grouped in families (my brother, hub be41a263: "How many different words for love? chesed?
 * ahavah? agape? racham? Maybe group like words/themes?"), one line each on how they differ, and the colours of the
 * families and of the Bible's sections. Only words the search index has (so each has a journey), written in the
 * index's own script (both checked by scripts/test-word-journeys.mts). A family is a pick of the main words, not every
 * word on the subject. `view`: the line is partly a reading of the word, and the page says so.
 * Colours are decoration only (bands, dots, borders): text keeps the theme's colours.
 */
export type FamilyWord = { id: string; script: string; name: string; meaning: string; line: string; view?: boolean };
export type Family = { id: string; name: string; hue: string; note?: string; words: FamilyWord[] };

const w = (id: string, script: string, name: string, meaning: string, line: string, view?: boolean): FamilyWord => ({ id, script, name, meaning, line, view });

export const FAMILIES: Family[] = [
  {
    id: "love",
    name: "Love",
    hue: "#e11d48",
    note: "You may also hear of storgē (family love) and erōs. Neither word is in the New Testament; storgē only turns up inside compounds, such as astorgos, \u201cwithout natural affection\u201d (Romans 1:31), and philostorgos, \u201ckindly affectioned\u201d (Romans 12:10).",
    words: [
      w("H0160", "אַהֲבָה", "ahavah", "love", "The broad Hebrew noun for love: between people, and God\u2019s love for Israel."),
      w("H0157", "אָהֵב", "ahav", "to love", "The everyday verb that ahavah belongs to: \u201cthou shalt love the LORD thy God\u201d."),
      w("H2617", "חֶסֶד", "chesed", "steadfast love, loyal kindness", "Kindness that keeps faith with someone, often inside a bond or promise. The KJV mostly says \u201cmercy\u201d.", true),
      w("H7356", "רַחַם", "racham", "compassion, tender mercy", "A felt tenderness; the same letters give the word for womb.", true),
      w("H1730", "דּוֹד", "dod", "beloved, love", "The lover\u2019s word in the Song of Songs; elsewhere it can simply mean an uncle."),
      w("G0026", "ἀγάπη", "agapē", "love", "The New Testament\u2019s main noun for love, as in 1 Corinthians 13."),
      w("G0025", "ἀγαπάω", "agapaō", "to love", "The verb that goes with agapē."),
      w("G5368", "φιλέω", "phileō", "to love, be fond of", "Warm affection, as between friends; it can also mean to kiss. It overlaps agapaō more than is often said.", true),
      w("G5360", "φιλαδελφία", "philadelphia", "brotherly love", "Love for a brother or sister, used of fellow believers."),
    ],
  },
  {
    id: "mercy",
    name: "Mercy and grace",
    hue: "#d97706",
    words: [
      w("H2617", "חֶסֶד", "chesed", "steadfast love, loyal kindness", "Loyal kindness, shown in what someone does.", true),
      w("H7356", "רַחַם", "racham", "compassion, tender mercy", "Mercy as a tender feeling for someone in need.", true),
      w("H2603", "חָנַן", "chanan", "to be gracious", "To show favour or pity; the verb in \u201cbe gracious unto thee\u201d."),
      w("H2580", "חֵן", "chen", "favour, grace", "The favour someone finds in another\u2019s eyes."),
      w("G1656", "ἔλεος", "eleos", "mercy", "Pity that acts; the Greek Old Testament often uses it for chesed.", true),
      w("G3628", "οἰκτιρμός", "oiktirmos", "compassion", "Compassion for someone\u2019s distress."),
      w("G4698", "σπλάγχνον", "splagchnon", "deep affection", "Literally the inward parts, used for the seat of feeling (the KJV\u2019s \u201cbowels\u201d)."),
      w("G5485", "χάρις", "charis", "grace, favour", "A kindness freely given; also thanks."),
    ],
  },
  {
    id: "peace",
    name: "Peace",
    hue: "#0284c7",
    words: [
      w("H7965", "שָׁלוֹם", "shalom", "peace, well-being", "More than no fighting: things being well. It is also a greeting."),
      w("H7999", "שָׁלֵם", "shalam", "to complete, repay", "The verb from the same root (Strong\u2019s spells it shalam): to finish, make good, make amends."),
      w("H8003", "שָׁלֵם", "shalem", "whole, complete", "The describing word: full, unbroken."),
      w("H7962", "שַׁלְוָה", "shalvah", "ease, quiet", "Being at ease and untroubled."),
      w("G1515", "εἰρήνη", "eirēnē", "peace", "The Greek word; the Greek Old Testament often uses it for shalom."),
    ],
  },
  {
    id: "spirit",
    name: "Spirit and breath",
    hue: "#0d9488",
    words: [
      w("H7307", "רוּחַ", "ruach", "wind, breath, spirit", "One word for all three; the verse around it tells you which."),
      w("H5397", "נְשָׁמָה", "neshamah", "breath", "The breath of life, as in Genesis 2:7."),
      w("G4151", "πνεῦμα", "pneuma", "spirit, breath", "The New Testament\u2019s word for spirit; John 3:8 plays on wind and spirit."),
      w("G4157", "πνοή", "pnoē", "breath, blast of wind", "Rare: the rushing wind of Acts 2:2."),
    ],
  },
  {
    id: "word",
    name: "Word",
    hue: "#7c3aed",
    words: [
      w("H1697", "דָּבָר", "davar", "word, thing", "A word, and also a matter or a deed."),
      w("H0565", "אִמְרָה", "imrah", "saying", "A poetic word for what someone says, often in Psalm 119."),
      w("H4405", "מִלָּה", "millah", "speech", "Another poetic word, mostly in Job."),
      w("G3056", "λόγος", "logos", "word, message", "A word, message or account; in John 1, the Word."),
      w("G4487", "ῥῆμα", "rhēma", "something said", "A spoken word or saying; it often overlaps logos.", true),
    ],
  },
  {
    id: "faith",
    name: "Faith and truth",
    hue: "#2563eb",
    words: [
      w("H0539", "אָמַן", "aman", "to be firm, believe", "To be steady; in one form, to believe (Genesis 15:6)."),
      w("H0530", "אֱמוּנָה", "emunah", "faithfulness", "Steadiness you can lean on (Habakkuk 2:4)."),
      w("H0571", "אֱמֶת", "emet", "truth", "Truth as something reliable."),
      w("H0982", "בָּטַח", "batach", "to trust", "To rely on someone and feel safe."),
      w("G4102", "πίστις", "pistis", "faith, trust", "Trust and belief; sometimes faithfulness."),
      w("G0225", "ἀλήθεια", "alētheia", "truth", "The Greek word for truth."),
    ],
  },
  {
    id: "hope",
    name: "Hope",
    hue: "#059669",
    words: [
      w("H8615", "תִּקְוָה", "tiqvah", "hope; a cord", "Hope, and also the cord in Rahab\u2019s window (Joshua 2)."),
      w("H3176", "יָחַל", "yachal", "to wait, hope", "Hoping as waiting."),
      w("H8431", "תּוֹחֶלֶת", "tochelet", "expectation", "What someone is waiting for; half its few verses are in Proverbs."),
      w("G1680", "ἐλπίς", "elpis", "hope", "The New Testament\u2019s word for hope."),
    ],
  },
  {
    id: "turning",
    name: "Sin and turning",
    hue: "#9333ea",
    words: [
      w("H2403", "חַטָּאָה", "chattaah", "sin", "Sin, and also the offering made for it."),
      w("H5771", "עָוֺן", "avon", "iniquity, guilt", "Wrongdoing together with the guilt or penalty it carries."),
      w("H6588", "פֶּשַׁע", "pesha", "transgression", "A breaking away; rebellion."),
      w("G0266", "ἁμαρτία", "hamartia", "sin", "The general word. Its root once meant missing a mark, though New Testament writers may not have had that picture in mind.", true),
      w("G3900", "παράπτωμα", "paraptōma", "trespass", "A false step."),
      w("H7725", "שׁוּב", "shuv", "to turn back", "To return; a usual Old Testament way to say repent."),
      w("G3341", "μετάνοια", "metanoia", "repentance", "Literally a change of mind.", true),
      w("G1994", "ἐπιστρέφω", "epistrephō", "to turn", "To turn round or turn back."),
    ],
  },
  {
    id: "life",
    name: "Life and soul",
    hue: "#16a34a",
    words: [
      w("H5315", "נֶפֶשׁ", "nephesh", "life, self, soul", "A living being or self; the KJV often says \u201csoul\u201d."),
      w("G5590", "ψυχή", "psuchē", "soul, life", "The self or the life; used much like nephesh.", true),
      w("G2222", "ζωή", "zōē", "life", "Life; in John especially the life God gives.", true),
      w("G0979", "βίος", "bios", "life, living", "Daily life, or what one lives on (Luke 15:12)."),
    ],
  },
  {
    id: "way",
    name: "Light and the way",
    hue: "#ca8a04",
    words: [
      w("H0216", "אוֹר", "or", "light", "Light, from the third verse of Genesis on."),
      w("G5457", "φῶς", "phōs", "light", "The Greek word for light."),
      w("H1870", "דֶּרֶךְ", "derekh", "way, road", "A road, and a way of living."),
      w("G3598", "ὁδός", "hodos", "way, road", "A road; in Acts, \u201cthe Way\u201d names the movement."),
      w("G5147", "τρίβος", "tribos", "path", "A worn path: \u201cmake his paths straight\u201d."),
    ],
  },
];

/** The first family a word is in. */
export const familyOf = (id: string): Family | null => FAMILIES.find((f) => f.words.some((x) => x.id === id)) ?? null;
/** The family entry for a word (the first family's). */
export const familyWord = (id: string): FamilyWord | null => familyOf(id)?.words.find((x) => x.id === id) ?? null;
/** The colour of a word with no family. */
export const PLAIN_HUE = "#0d9488";

/** The Bible's sections (lib/word-journeys.ts OT_GROUPS, NT_GROUPS), each with its colour. */
export const SECTION_HUE: Record<string, string> = {
  Torah: "#d97706",
  History: "#0284c7",
  "Wisdom & Poetry": "#7c3aed",
  Prophets: "#059669",
  Gospels: "#e11d48",
  Acts: "#ea580c",
  Letters: "#2563eb",
  Revelation: "#9333ea",
};

/** A six-digit hex colour with some transparency, as rgba (no color-mix or /NN classes: Safari 15.6). */
export const tint = (hex: string, a: number) => {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${(v >> 16) & 255}, ${(v >> 8) & 255}, ${v & 255}, ${a})`;
};
