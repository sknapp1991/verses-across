/**
 * Sacred music across the ages: research for the private lab (my brother, hub b085989b: "listening to music of
 * different religions or historical eras ... like a treble/bass clef sheet-music layout with notes as the
 * progression"). Read by src/components/sacred-music-view.tsx; Music in the Bible (bible-music.ts) covers the Bible's
 * own instruments and singers and is linked, not repeated.
 *
 * The page is a grand staff: time runs left to right through ERAS, each tradition sits on its own line or space
 * (LINES, top of the treble staff to the bottom of the bass), and each piece or form is a note. EDGES join notes along
 * lines of influence that historians generally accept; where the link is looser, its label says so.
 *
 * Listening: recordings played on the page are Wikimedia Commons files whose licence is Public domain, CC0 or CC BY
 * (checked by scripts/build-sacred-commons.mts → src/lib/sacred-commons.ts; a file that fails isn't played). Recitation
 * of scripture (the Qur'an and the call to prayer, Torah cantillation, Vedic and sutra recitation) is only ever linked,
 * to recordings of human reciters, never played here with anything added.
 */
import type { TextRef } from "./sacred-art";

export const ERAS = [
  { id: "ancient", name: "Before 500 BCE" },
  { id: "classical", name: "500 BCE–300 CE" },
  { id: "late", name: "300–700" },
  { id: "early", name: "700–1000" },
  { id: "high", name: "1000–1300" },
  { id: "latemed", name: "1300–1500" },
  { id: "ren", name: "1500–1600" },
  { id: "baroque", name: "1600–1750" },
  { id: "c19", name: "1750–1900" },
  { id: "modern", name: "1900–today" },
] as const;
export type MusicEra = (typeof ERAS)[number]["id"];

/**
 * The staff positions, top to bottom: the treble staff's five lines and four spaces (F5 down to E4), then the bass
 * staff's (A3 down to G2). Abrahamic traditions in the treble, the traditions of India and East Asia in the bass.
 */
export const LINES = [
  { id: "gospel", name: "Spirituals and gospel", short: "Gospel", staff: "treble" },
  { id: "hymn", name: "Protestant hymns and chorales", short: "Hymns", staff: "treble" },
  { id: "poly", name: "Western choral polyphony", short: "Polyphony", staff: "treble" },
  { id: "latin", name: "Latin chant", short: "Latin chant", staff: "treble" },
  { id: "byz", name: "Greek and Slavic Orthodox chant", short: "Orthodox", staff: "treble" },
  { id: "eastch", name: "Syriac and Ethiopian chant", short: "Syriac, Ethiopian", staff: "treble" },
  { id: "jewish", name: "Jewish psalmody, cantillation and cantorial song", short: "Jewish", staff: "treble" },
  { id: "quran", name: "Qur'anic recitation and the call to prayer", short: "Qur'an", staff: "treble" },
  { id: "sufi", name: "Sufi music", short: "Sufi", staff: "treble" },
  { id: "sikh", name: "Sikh kirtan", short: "Sikh", staff: "bass" },
  { id: "bhakti", name: "Hindu devotional song", short: "Bhakti", staff: "bass" },
  { id: "vedic", name: "Vedic chant", short: "Vedic", staff: "bass" },
  { id: "zoro", name: "Zoroastrian chant", short: "Zoroastrian", staff: "bass" },
  { id: "pali", name: "Theravada Buddhist chant", short: "Pali", staff: "bass" },
  { id: "tibet", name: "Tibetan Buddhist chant", short: "Tibetan", staff: "bass" },
  { id: "eabud", name: "Chinese and Japanese Buddhist chant", short: "E. Asian Buddhist", staff: "bass" },
  { id: "china", name: "Chinese ritual music", short: "Chinese ritual", staff: "bass" },
  { id: "shinto", name: "Shinto and Japanese court music", short: "Shinto", staff: "bass" },
] as const;
export type LineId = (typeof LINES)[number]["id"];

/**
 * A scale or mode drawn on a small treble staff. Pitches like "D4", "Bb4", "F#4"; "Ed4" is E a quarter tone flat
 * (drawn with a reversed flat). `note` says how close the picture is.
 */
export type Scale = { name: string; notes: string[]; note: string };

/** A recording: played on the page (a Commons file checked by the build script) or linked. */
export type Listen =
  | { kind: "play"; file: string; title: string; by: string }
  | { kind: "link"; href: string; title: string; by: string; licence?: string };

export type MusicNote = {
  id: string;
  name: string;
  line: LineId;
  era: MusicEra;
  /** where in its era's column, 0 (left) to 1 (right) */
  at: number;
  date: string;
  /** the text it sets, linked into the reader */
  text?: TextRef;
  /** the text in words, when the site doesn't have it */
  textNote?: string;
  scale?: Scale;
  /** said instead of a scale when nothing honest can be drawn */
  scaleNote?: string;
  instruments: string;
  /** two or three sentences */
  history: string;
  listen?: Listen[];
  /** link to the Music in the Bible page */
  bibleMusic?: boolean;
};

const bible = (b: string, c: number, v: number | undefined, l: string): TextRef => ({ w: "bible", b, c, v, l });

export const NOTES: MusicNote[] = [
  /* ---------------- before 500 BCE ---------------- */
  {
    id: "rigveda",
    name: "Rig Veda recitation",
    line: "vedic",
    era: "ancient",
    at: 0.2,
    date: "hymns composed c. 1500–1000 BCE; recited ever since",
    text: { w: "vedas", b: "rv1", c: 1, l: "Rig Veda 1.1, to Agni" },
    scale: {
      name: "Three pitch accents",
      notes: ["D4", "E4", "F4"],
      note: "An approximation: the base pitch (udatta) in the middle, the low accent (anudatta) about a tone below it, and the higher, falling accent (svarita) about a semitone above, as many reciters sound them today.",
    },
    instruments: "Voice alone.",
    history:
      "The Vedas were handed down by mouth for some three thousand years with great exactness, using memory methods that recite each verse in several patterns, word by word and in pairs. UNESCO named the tradition of Vedic chanting a masterpiece of the oral heritage of humanity in 2003.",
  },
  {
    id: "gathas",
    name: "The Gathas",
    line: "zoro",
    era: "ancient",
    at: 0.5,
    date: "composed perhaps between 1500 and 500 BCE (the date is debated)",
    text: { w: "gathas", b: "gathas", c: 1, l: "Yasna 28, the first Gatha" },
    scaleNote: "Chanted on a few pitches close to speech; no scale is written down.",
    instruments: "Voice alone, by priests at the fire.",
    history:
      "Zoroastrians hold that the seventeen Gathas are the hymns of Zarathustra himself. Priests chant them within the Yasna, the main act of worship, in old Avestan, a language few hearers speak, keeping the sound by memory.",
  },
  {
    id: "temple-psalmody",
    name: "Temple psalmody",
    line: "jewish",
    era: "ancient",
    at: 0.75,
    date: "the First Temple, c. 950–586 BCE, as the Bible tells it",
    text: bible("1ch", 15, 16, "1 Chronicles 15:16 and Psalm 150"),
    scaleNote: "No notation survives, so nobody knows how it sounded.",
    instruments: "Lyre (kinnor), harp (nevel), cymbals, trumpets and the shofar.",
    history:
      "The Bible credits David with appointing Levite singers and players for worship, and many psalms carry musical notes in their headings that are now hard to read. The tunes are lost; the words became the songbook of synagogue and church.",
    bibleMusic: true,
  },
  {
    id: "samaveda",
    name: "Sama Veda chant",
    line: "vedic",
    era: "ancient",
    at: 0.95,
    date: "collected by c. 1000 BCE or later; chanted ever since",
    text: { w: "vedas", b: "sv", c: 1, l: "Sama Veda, part 1" },
    scale: {
      name: "A falling line of a few notes",
      notes: ["G4", "F4", "E4", "D4", "C4"],
      note: "An approximation: Sama chant moves mostly downward through five to seven numbered notes.",
    },
    instruments: "Voice alone.",
    history:
      "The Sama Veda takes verses, mostly from the Rig Veda, and sets them to melodies (samans) sung at the soma sacrifice. Indian tradition sees it as the root of its music. A few families still keep its chant schools alive.",
    listen: [
      {
        kind: "link",
        href: "https://commons.wikimedia.org/wiki/File:%E0%A4%A6%E0%A4%BF%E0%A4%B6%E0%A4%BE%E0%A4%82%E0%A4%B5%E0%A5%8D%E0%A4%B0%E0%A4%A4%E0%A4%AE%E0%A5%8D_Disham_Vratam.ogg",
        title: "Disham Vratam, a saman (opens on Wikimedia Commons)",
        by: "Seetharaman G.K.",
        licence: "CC0",
      },
    ],
  },

  /* ---------------- 500 BCE–300 CE ---------------- */
  {
    id: "pali-chant",
    name: "Pali chanting",
    line: "pali",
    era: "classical",
    at: 0.3,
    date: "from the Buddha's time (5th century BCE); the texts were written down in Sri Lanka in the 1st century BCE",
    text: { w: "dhammapada", b: "dhp", c: 1, l: "Dhammapada 1" },
    scaleNote: "Close to speech, on two or three pitches, with a steady pulse.",
    instruments: "Voices, often a whole community of monks together.",
    history:
      "The first monks memorised the Buddha's teachings and recited them together, and the repetitions in the texts helped them remember. Theravada monks still chant protective verses (paritta) and the monastic rules in Pali.",
    listen: [
      {
        kind: "link",
        href: "https://commons.wikimedia.org/wiki/File:Bhikkhu_P%C4%81%E1%B9%ADimokkha_Pali.ogg",
        title: "The monks' rule (Patimokkha) recited in Pali (opens on Wikimedia Commons)",
        by: "พระวินัยธร",
        licence: "CC BY 3.0",
      },
    ],
  },
  {
    id: "second-temple",
    name: "Second Temple psalms and the Hallel",
    line: "jewish",
    era: "classical",
    at: 0.45,
    date: "c. 515 BCE–70 CE",
    text: bible("psa", 113, 1, "Psalms 113-118 (the Hallel)"),
    scaleNote: "No notation survives.",
    instruments: "Levite choir with lyres, harps, cymbals and trumpets.",
    history:
      "Levites sang a psalm at the daily offerings, and the Mishnah lists one for each day of the week. The Hallel psalms were sung at the pilgrim feasts; the Gospels say Jesus and his disciples sang a hymn after the Passover meal, which many take to be the Hallel (Mark 14:26).",
    bibleMusic: true,
  },
  {
    id: "shijing",
    name: "The Odes and Zhou ritual music",
    line: "china",
    era: "classical",
    at: 0.15,
    date: "odes from c. 1000–600 BCE; the bells of Marquis Yi c. 433 BCE",
    text: { w: "shih-king", b: "shih-king", c: 65, l: "Shih King, Sacrificial Odes of Shang 1 (The Na)" },
    scale: { name: "Five-note (pentatonic) scale", notes: ["C4", "D4", "E4", "G4", "A4"], note: "The gong mode, the basic Chinese five-note scale." },
    instruments: "Bronze bells, stone chimes, drums, flutes and zithers.",
    history:
      "The Book of Odes collects 305 songs, some sung at ancestral sacrifices. Confucius taught that ritual and music shape a person's character. A set of 65 bronze bells from the tomb of Marquis Yi of Zeng (c. 433 BCE) shows how large and finely tuned this music could be.",
  },
  {
    id: "early-church",
    name: "Early Christian hymns",
    line: "byz",
    era: "classical",
    at: 0.8,
    date: "1st–3rd century",
    text: bible("col", 3, 16, "Colossians 3:16"),
    scaleNote: "The Oxyrhynchus hymn (late 3rd century) is the oldest Christian hymn found with musical notation, in Greek letter signs.",
    instruments: "Voices; Christian writers of the time often spoke against instruments in worship.",
    history:
      "The first Christians sang 'psalms and hymns and spiritual songs' (Colossians 3:16), and some New Testament passages may quote early hymns (Philippians 2:6-11). A papyrus from Oxyrhynchus in Egypt preserves a hymn to the Trinity with its notes.",
  },
  {
    id: "fanbai",
    name: "Chinese Buddhist hymns (fanbai)",
    line: "eabud",
    era: "classical",
    at: 0.95,
    date: "from the 3rd century",
    text: { w: "lotus", b: "lotus", c: 25, l: "Lotus Sutra 25, Kuan-yin (often chanted)" },
    scaleNote: "Usually five-note melodies, sung slowly to a wooden fish drum.",
    instruments: "Voices with the wooden fish (muyu), bells and a hand chime.",
    history:
      "As Buddhism came to China, monks set the sutras and hymns to Chinese melodies. Legend credits the poet Cao Zhi (192–232) with the first fanbai, after he heard chanting in the hills. The 'Universal Gate' chapter of the Lotus Sutra, about Guanyin, is still widely chanted.",
    listen: [
      {
        kind: "link",
        href: "https://commons.wikimedia.org/wiki/File:Bore_Xinjing_%E8%88%AC%E8%8B%A5%E5%BF%83%E7%BB%8F_(Heart_Sutra)_in_Mandarin_recited_by_a_Chinese_Buddhist_layperson.ogg",
        title: "The Heart Sutra recited in Mandarin (opens on Wikimedia Commons)",
        by: "Nyarlathotep1001",
        licence: "CC0",
      },
    ],
  },

  /* ---------------- 300–700 ---------------- */
  {
    id: "ephrem",
    name: "Ephrem's teaching hymns",
    line: "eastch",
    era: "late",
    at: 0.1,
    date: "4th century (Ephrem died in 373)",
    textNote: "Ephrem's own Syriac poems (madrashe), on Bible stories and teaching",
    scaleNote: "Sung to named melodies of the time, most now lost.",
    instruments: "Voices: choirs of women, a later writer says.",
    history:
      "Ephrem the Syrian wrote hundreds of hymns in Nisibis and Edessa and, a later writer says, trained choirs of women to sing them. Syriac churches still sing his hymns, and he is honoured by Orthodox, Catholic and other churches.",
  },
  {
    id: "ambrosian",
    name: "Ambrose's hymns and Milanese chant",
    line: "latin",
    era: "late",
    at: 0.2,
    date: "late 4th century",
    text: { w: "confessions", b: "confessions", c: 9, v: 15, l: "Augustine, Confessions 9.15" },
    scale: { name: "A simple stepwise hymn tune", notes: ["D4", "E4", "F4", "G4", "A4"], note: "Ambrose's hymns have eight four-line stanzas, four beats to a line; the tunes now sung with them are later." },
    instruments: "Voices, the congregation singing in two alternating groups.",
    history:
      "Bishop Ambrose of Milan had his people sing psalms and hymns 'after the manner of the East' in 386, and Augustine wrote that he wept on hearing them. Milan still keeps its own Ambrosian chant, apart from the Gregorian.",
  },
  {
    id: "romanos",
    name: "Romanos the Melodist's kontakia",
    line: "byz",
    era: "late",
    at: 0.45,
    date: "6th century",
    text: bible("luk", 2, 7, "Luke 2 (his Christmas kontakion)"),
    scaleNote: "The tunes were passed on by ear; only the texts and their model melodies' names survive.",
    instruments: "A soloist and a choir answering with a refrain.",
    history:
      "Romanos, a deacon in Constantinople, wrote long sung sermons (kontakia), each stanza ending in the same refrain. Scholars see Syriac hymn forms behind the kontakion. His Christmas hymn, 'Today the Virgin...', is still sung in Orthodox churches.",
  },
  {
    id: "yared",
    name: "Ethiopian zema",
    line: "eastch",
    era: "late",
    at: 0.55,
    date: "6th century, as Ethiopian tradition tells it",
    textNote: "The Ge'ez liturgy and hymn books (the Deggwa)",
    scaleNote: "Three modes: ge'ez, ezel and araray.",
    instruments: "Voices with the sistrum (tsenatsel), the drum (kebero) and prayer staffs (mequamia) that mark the beat.",
    history:
      "The Ethiopian Orthodox Church holds that Saint Yared received its chant and its three modes. Its trained singers (debtera) still sing and dance it, swaying with their staffs, in the old Ge'ez language.",
  },
  {
    id: "quran-recitation",
    name: "Qur'anic recitation",
    line: "quran",
    era: "late",
    at: 0.8,
    date: "from 610, recited ever since",
    text: { w: "quran", b: "quran", c: 1, l: "Qur'an 1, al-Fatiha" },
    scale: {
      name: "Maqam Bayati (one mode some reciters use)",
      notes: ["D4", "Ed4", "F4", "G4", "A4", "Bb4", "C5", "D5"],
      note: "An approximation. The second note is a quarter tone flat, between E and E-flat. Reciters choose modes by ear, and many don't think of them as music at all.",
    },
    instruments: "The human voice alone.",
    history:
      "Muslims hold the Qur'an to be God's word, revealed to Muhammad and recited aloud from the beginning. The rules of tajwid govern how each sound is made and how long it is held. Muslims don't count recitation as music, though great reciters are loved for their voices.",
    listen: [
      { kind: "link", href: "https://quran.com/1", title: "Al-Fatiha with many human reciters (quran.com)", by: "quran.com" },
      {
        kind: "link",
        href: "https://commons.wikimedia.org/wiki/File:Oldest_recording_of_the_Quran_1885.oga",
        title: "An early recording of Qur'an recitation in Mecca, commissioned by Christiaan Snouck Hurgronje, date uncertain (opens on Wikimedia Commons)",
        by: "Snouck Hurgronje's recordings",
        licence: "Public domain",
      },
    ],
  },
  {
    id: "adhan",
    name: "The call to prayer (adhan)",
    line: "quran",
    era: "late",
    at: 0.95,
    date: "from c. 622, in Medina",
    text: { w: "hadith", b: "bukhari", c: 10, l: "Sahih al-Bukhari, book 10 (the Call to Prayers)" },
    scaleNote: "Called freely by one voice; each muezzin and each city has its own way.",
    instruments: "One voice, from a minaret or, today, a loudspeaker.",
    history:
      "The hadith tell how the first Muslims in Medina chose a human voice to call to prayer, rather than a bell or a horn. Bilal ibn Rabah, a freed slave from Abyssinia, was the first muezzin. Its words are not a Qur'an verse.",
  },

  /* ---------------- 700–1000 ---------------- */
  {
    id: "alvars",
    name: "Tamil devotional hymns (Alvars and Nayanars)",
    line: "bhakti",
    era: "early",
    at: 0.1,
    date: "6th–9th century",
    textNote: "Tamil hymns to Vishnu (the Divya Prabandham) and to Shiva (the Tevaram)",
    scaleNote: "Sung in temple melodies (pann) that later fed into Carnatic ragas.",
    instruments: "Voices with cymbals; temple drums and oboes (nadaswaram) in later practice.",
    history:
      "Poet-saints in South India sang love for Vishnu (the Alvars) and for Shiva (the Nayanars) in Tamil, the people's language, going from temple to temple. Their hymns are still sung daily in South Indian temples and started the bhakti movement that spread north.",
  },
  {
    id: "kagura",
    name: "Kagura",
    line: "shinto",
    era: "early",
    at: 0.2,
    date: "its origin story is told in the Kojiki (712)",
    text: { w: "kojiki", b: "kojiki", c: 16, l: "Kojiki 16, the heavenly rock-dwelling" },
    scale: { name: "Ritsu scale (one form)", notes: ["D4", "E4", "G4", "A4", "B4"], note: "One of the two scales of Japanese court and shrine music, shown from D." },
    instruments: "Kagura flute, the six-string wagon zither, the hichiriki reed pipe and wooden clappers.",
    history:
      "The Kojiki tells how the goddess Ame-no-Uzume danced outside the cave where the sun goddess hid, and the gods' laughter drew her out. Shinto shrines keep sacred dance and music (kagura) as offerings to the kami, from the court's mikagura to village festivals.",
  },
  {
    id: "gregorian",
    name: "Gregorian chant",
    line: "latin",
    era: "early",
    at: 0.35,
    date: "8th–9th century (named after Pope Gregory I, who died in 604)",
    text: bible("act", 2, 1, "Acts 2:1-4 (Pentecost, the feast of the sequence on the recording)"),
    scale: { name: "Mode 1 (Dorian)", notes: ["D4", "E4", "F4", "G4", "A4", "B4", "C5", "D5"], note: "The first of the eight church modes: the white notes from D to D." },
    instruments: "Voices alone, in unison.",
    history:
      "Under Charlemagne, Frankish singers took up the chant of Rome and blended it with their own; later legend gave the credit to Pope Gregory the Great. The first written signs (neumes) appear in the 9th century, and Guido of Arezzo's staff lines (c. 1025) let singers read a tune they had never heard.",
    listen: [{ kind: "play", file: "Veni.sancte.spiritus.ogg", title: "Veni Sancte Spiritus, the Pentecost sequence (a later chant, 13th century)", by: "Membeth" }],
  },
  {
    id: "octoechos",
    name: "Byzantine chant and the eight modes",
    line: "byz",
    era: "early",
    at: 0.45,
    date: "8th century onward",
    textNote: "The Orthodox services: psalms, canons and hymns",
    scale: {
      name: "First mode (a rough picture)",
      notes: ["D4", "E4", "F4", "G4", "A4", "B4", "C5", "D5"],
      note: "Byzantine modes use intervals that Western scales don't have; this only shows the range.",
    },
    instruments: "Voices, over a held drone note (the ison).",
    history:
      "Byzantine hymns are sorted into eight modes (the Octoechos), a system tradition links to John of Damascus. A written notation of signs grew from the 10th century. Greek Orthodox churches sing in this tradition today.",
  },
  {
    id: "cantillation",
    name: "Torah cantillation",
    line: "jewish",
    era: "early",
    at: 0.6,
    date: "accent signs written by the Masoretes of Tiberias, 9th–10th century",
    text: bible("neh", 8, 8, "Nehemiah 8:8"),
    scaleNote: "Each community (Ashkenazi, Sephardi, Yemenite and others) sings the same signs to its own tunes.",
    instruments: "One voice, reading from the scroll.",
    history:
      "The Bible is read aloud in synagogue in a chant guided by small signs above and below the Hebrew words (te'amim), which mark both the melody and the grammar. The Masoretes of Tiberias wrote the system down; the chanting itself is older.",
    listen: [
      {
        kind: "link",
        href: "https://commons.wikimedia.org/wiki/File:Cantillation_Example_Torah_Ashkenazi.ogg",
        title: "A short Torah reading in Ashkenazi cantillation (opens on Wikimedia Commons)",
        by: "Ezra Katz",
        licence: "CC BY-SA 3.0",
      },
    ],
  },
  {
    id: "shomyo",
    name: "Shomyo (Japanese Buddhist chant)",
    line: "eabud",
    era: "early",
    at: 0.5,
    date: "from the 8th century",
    textNote: "Sutras and hymns in Sanskrit, Chinese and Japanese",
    scale: { name: "Ryo scale (one form)", notes: ["D4", "E4", "F#4", "A4", "B4"], note: "Shomyo uses the ryo and ritsu scales of court music; shown from D." },
    instruments: "Voices, with bells, gongs and cymbals.",
    history:
      "Buddhist chant came to Japan from China and Korea; monks chanted at the dedication of the Great Buddha at Todai-ji in 752. The Tendai and Shingon schools kept shomyo, and it shaped later Japanese singing.",
  },
  {
    id: "gagaku",
    name: "Gagaku (court music)",
    line: "shinto",
    era: "early",
    at: 0.75,
    date: "formed between the 7th and 10th centuries",
    textNote: "Mostly instrumental; its song part includes old Shinto kagura songs",
    scale: { name: "Ritsu scale (one form)", notes: ["D4", "E4", "G4", "A4", "B4"], note: "Shown from D." },
    instruments: "Sho (mouth organ), hichiriki (reed pipe), ryuteki (flute), biwa (lute), koto (zither) and drums.",
    history:
      "Gagaku joins music brought from Tang China and Korea with Japan's own shrine and court songs. Japan's imperial court has played it for over a thousand years, and it is heard at shrine festivals and imperial ceremonies.",
  },

  /* ---------------- 1000–1300 ---------------- */
  {
    id: "hildegard",
    name: "Hildegard of Bingen",
    line: "latin",
    era: "high",
    at: 0.35,
    date: "1098–1179",
    text: bible("isa", 11, 1, "Isaiah 11:1 (the branch from Jesse)"),
    scale: { name: "Wide, soaring chant", notes: ["C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5", "D5", "E5"], note: "Her melodies often span more than an octave and a half." },
    instruments: "Voices alone.",
    history:
      "Hildegard, abbess of Rupertsberg in the Rhineland, wrote on her visions, on medicine and on theology, and about seventy chants. 'O frondens virga' praises Mary as the flowering branch of Isaiah 11:1. The Catholic Church named her a Doctor of the Church in 2012.",
    listen: [{ kind: "play", file: "O frondens 2.ogg", title: "O frondens virga", by: "Makemi" }],
  },
  {
    id: "organum",
    name: "Organum (Notre-Dame of Paris)",
    line: "poly",
    era: "high",
    at: 0.5,
    date: "described c. 900; at its height in Paris c. 1200",
    text: bible("psa", 98, 3, "Psalm 98:3 (Perotin's Viderunt omnes)"),
    scale: { name: "Open fifths over a held chant note", notes: ["D4", "A4", "D5"], note: "The chant is held long and low while the upper voices weave over it." },
    instruments: "Voices: a held chant tone and one to three moving parts.",
    history:
      "Singers first added a second line moving with the chant (described in the Musica enchiriadis, c. 900). At Notre-Dame, Leonin and Perotin stretched the chant into long held notes with lively parts above; Perotin's four-voice Viderunt omnes was probably sung there at Christmas 1198.",
  },
  {
    id: "znamenny",
    name: "Znamenny chant",
    line: "byz",
    era: "high",
    at: 0.75,
    date: "from the 11th century",
    textNote: "Church Slavonic services",
    scaleNote: "Built on a church scale of overlapping groups of notes, written in its own sign notation (znamya, 'signs').",
    instruments: "Men's voices in unison.",
    history:
      "When Kyivan Rus became Christian (988), it took Byzantine chant and grew its own. Znamenny chant is named after its notation signs. Old Believers still sing it, and Russian composers drew on its melodies.",
  },
  {
    id: "mevlevi",
    name: "The Mevlevi sema",
    line: "sufi",
    era: "high",
    at: 0.85,
    date: "13th century, after Rumi (died 1273)",
    text: { w: "masnavi", b: "masnavi-1", c: 1, l: "Masnavi, Book I, the song of the reed" },
    scaleNote: "Uses Turkish makams, with intervals between Western half steps.",
    instruments: "Ney (reed flute), kudum (small drums), rebab, tanbur and voices.",
    history:
      "The Masnavi opens with the reed flute crying for the reed bed it was cut from, a picture of the soul longing for God. The Mevlevi order, founded by Rumi's followers, turned listening and turning into a ceremony, the sema, with set music in four parts.",
  },

  /* ---------------- 1300–1500 ---------------- */
  {
    id: "qawwali",
    name: "Qawwali",
    line: "sufi",
    era: "latemed",
    at: 0.1,
    date: "from Amir Khusrau (1253–1325)",
    textNote: "Persian, Hindavi, Urdu and Punjabi Sufi poems",
    scaleNote: "Built on ragas, with a lead singer and a chorus that repeats and builds.",
    instruments: "Voices and hand-clapping, with tabla and dholak drums and, since the 19th century, the harmonium.",
    history:
      "Qawwali grew in the Chishti Sufi order of North India; tradition credits Amir Khusrau, a disciple of Nizamuddin Auliya, with its form. It is sung at Sufi shrines to bring listeners toward a state of ecstatic love of God.",
  },
  {
    id: "machaut",
    name: "Machaut's Mass of Our Lady",
    line: "poly",
    era: "latemed",
    at: 0.35,
    date: "c. 1360s",
    textNote: "The Latin Mass (the Gloria opens with Luke 2:14)",
    text: bible("luk", 2, 14, "Luke 2:14"),
    scaleNote: "Four voices, with sharp, bright harmonies that sound strange to modern ears.",
    instruments: "Four voices; instruments may have doubled them.",
    history:
      "Guillaume de Machaut, a poet and canon of Reims cathedral, wrote the earliest complete setting of the Mass by one known composer. It was sung at Reims at a Saturday Mass of the Virgin, endowed for the souls of Machaut and his brother.",
  },
  {
    id: "tibetan",
    name: "Tibetan monastic chant",
    line: "tibet",
    era: "latemed",
    at: 0.6,
    date: "the Gyume (1433) and Gyuto (1474) tantric colleges",
    textNote: "Tantric ritual texts and prayers",
    scale: { name: "One deep note with overtones", notes: ["D3", "F#4"], note: "Some monks sing a very low note while sounding a higher overtone with it, so one voice gives a chord." },
    instruments: "Voices, long horns (dungchen), double-reed oboes (gyaling), drums, cymbals and bells.",
    history:
      "Tibetan Buddhism took its chant from Indian teachers and grew its own styles. Monks of the Gyume and Gyuto colleges are known for deep 'chord' chanting. The chant is written in a notation of curved lines (yang-yig) showing the rise and fall of the voice.",
    listen: [
      {
        kind: "link",
        href: "https://commons.wikimedia.org/wiki/File:Samuel_Corwin_-_09_-_Tibetan_Monks_Chanting_at_Gyuto_Branch_Monastery_House_No_422_McLeod_Ganj.ogg",
        title: "Monks chanting at a Gyuto branch house, McLeod Ganj (opens on Wikimedia Commons)",
        by: "Samuel Corwin",
        licence: "CC BY 4.0",
      },
    ],
  },
  {
    id: "gurbani-kirtan",
    name: "Gurbani kirtan",
    line: "sikh",
    era: "latemed",
    at: 0.85,
    date: "from Guru Nanak (1469–1539)",
    text: { w: "ggs", b: "opening-banis-japji-so-dar-sohila", c: 1, l: "Guru Granth Sahib, the opening" },
    scaleNote: "The Guru Granth Sahib is arranged by raga: 31 named ragas head its sections.",
    instruments: "Rabab (lute) in Guru Nanak's day; today mostly harmonium and tabla.",
    history:
      "Guru Nanak sang his hymns to the rabab of his companion Bhai Mardana, a Muslim musician. Sikh scripture is meant to be sung: it names the raga for each hymn. Kirtan is sung through the day at the Harmandir Sahib in Amritsar.",
  },

  /* ---------------- 1500–1600 ---------------- */
  {
    id: "luther-chorale",
    name: "Luther's chorales",
    line: "hymn",
    era: "ren",
    at: 0.3,
    date: "1520s (Ein feste Burg, c. 1529)",
    text: bible("psa", 46, 1, "Psalm 46"),
    scale: { name: "Major (Ionian)", notes: ["C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5"], note: "Ein feste Burg is in a plain major key." },
    instruments: "The whole congregation in unison; later with organ and choir harmonies.",
    history:
      "Martin Luther wanted everyone, not only the choir, to sing in their own language. He wrote German hymns (chorales), some reworked from Latin chants. 'Ein feste Burg ist unser Gott' ('A mighty fortress is our God') is his paraphrase of Psalm 46.",
    listen: [{ kind: "play", file: '"Ein feste Burg" performed by the United States Army Band in December 2018.oga', title: "Ein feste Burg", by: "United States Army Band" }],
  },
  {
    id: "bhajan",
    name: "Bhajan and sankirtan",
    line: "bhakti",
    era: "ren",
    at: 0.4,
    date: "16th century (Chaitanya, Mirabai, Surdas, Tulsidas)",
    text: { w: "gita", b: "gita", c: 9, v: 26, l: "Bhagavad Gita 9:26 (devotion)" },
    scale: { name: "A raga family: Kafi thaat", notes: ["C4", "D4", "Eb4", "F4", "G4", "A4", "Bb4", "C5"], note: "One of the parent scales of North Indian ragas, often used for devotional songs." },
    instruments: "Voices, cymbals (kartal), drums (mridanga, dholak), harmonium today.",
    history:
      "In the bhakti movement, saints sang their love for God in everyday languages. Chaitanya led crowds in Bengal singing the names of Krishna (sankirtan); Mirabai, Surdas and Tulsidas wrote songs still sung across India.",
  },
  {
    id: "genevan",
    name: "The Genevan Psalter",
    line: "hymn",
    era: "ren",
    at: 0.6,
    date: "completed 1562",
    text: bible("psa", 100, 1, "Psalm 100 ('Old Hundredth')"),
    scale: { name: "Major-like mode", notes: ["G4", "A4", "B4", "C5", "D5", "E5", "F#5", "G5"], note: "The Old Hundredth tune moves stepwise, one note per syllable." },
    instruments: "The congregation in unison, unaccompanied, as Calvin wished.",
    history:
      "John Calvin had all 150 psalms put into French verse and set to plain tunes for everyone to sing. Louis Bourgeois wrote many of the melodies. His tune for Psalm 134 became the 'Old Hundredth', sung in English to 'All people that on earth do dwell' (Psalm 100).",
  },
  {
    id: "palestrina",
    name: "Palestrina's Pope Marcellus Mass",
    line: "poly",
    era: "ren",
    at: 0.65,
    date: "published 1567",
    textNote: "The Latin Mass (Kyrie: 'Lord, have mercy')",
    scale: { name: "Flowing modal lines", notes: ["F4", "G4", "A4", "Bb4", "C5", "D5", "E5", "F5"], note: "Smooth stepwise lines in six voices, every word clear." },
    instruments: "Six voices, unaccompanied.",
    history:
      "The Council of Trent wanted church music in which the words could be heard. A later legend says this Mass persuaded it not to ban polyphony; historians doubt the story, but the clear, calm style became the model for Catholic church music.",
    listen: [{ kind: "play", file: "Missa Papae Marcelli - I. Kyrie.flac", title: "Kyrie, from the Pope Marcellus Mass", by: "European Archive (historic recording)" }],
  },

  /* ---------------- 1600–1750 ---------------- */
  {
    id: "monteverdi",
    name: "Monteverdi's Vespers",
    line: "poly",
    era: "baroque",
    at: 0.1,
    date: "1610",
    text: bible("psa", 110, 1, "Psalm 110 (Dixit Dominus)"),
    scaleNote: "Old chant tones carried inside new, theatrical writing for voices and instruments.",
    instruments: "Soloists, double choir, cornetts, sackbuts, strings and organ.",
    history:
      "Claudio Monteverdi set the evening psalms for feasts of the Virgin, holding the old chant melodies inside the bold new style he had used in opera. It bridges Renaissance and Baroque.",
  },
  {
    id: "bach-passion",
    name: "Bach's St Matthew Passion",
    line: "hymn",
    era: "baroque",
    at: 0.45,
    date: "first performed in Leipzig, 1727",
    text: bible("mat", 26, 1, "Matthew 26-27"),
    scaleNote: "Major and minor keys, with chorales harmonised in four parts.",
    instruments: "Two choirs, two orchestras, soloists and organ.",
    history:
      "Johann Sebastian Bach set Matthew's Passion for Good Friday in Leipzig: the Gospel sung by a tenor, the crowd by the choir, with arias and chorales the congregation knew. It was rarely heard after his death until Felix Mendelssohn revived it in 1829.",
    listen: [{ kind: "play", file: "Bach - St. Matthew Passion - Lord, Have Mercy On Me (Beal, Menuhin, Doráti).flac", title: "'Erbarme dich' ('Have mercy, Lord'), in English", by: "Beal, Menuhin, Doráti (1948)" }],
  },
  {
    id: "watts",
    name: "Isaac Watts and Charles Wesley",
    line: "hymn",
    era: "baroque",
    at: 0.7,
    date: "1707 (Watts' Hymns and Spiritual Songs) to the 1780s (Wesley)",
    text: { w: "bible", b: "gal", c: 6, v: 14, l: "Galatians 6:14 ('When I survey the wondrous cross')" },
    scale: { name: "Major (Ionian)", notes: ["C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5"], note: "Plain tunes in common metre, easy for anyone to learn." },
    instruments: "The congregation, often 'lined out': a leader sings each line first.",
    history:
      "English churches had mostly sung only psalms. Isaac Watts wrote new hymns in plain words ('When I survey the wondrous cross'), and Charles Wesley wrote some six thousand for the Methodist revival. Their hymns crossed the Atlantic and shaped American singing.",
  },
  {
    id: "messiah",
    name: "Handel's Messiah",
    line: "poly",
    era: "baroque",
    at: 0.85,
    date: "first performed in Dublin, 1742",
    text: bible("rev", 19, 6, "Revelation 19:6 (Hallelujah)"),
    scaleNote: "The Hallelujah chorus is in D major, with trumpets and drums.",
    instruments: "Choir, soloists, strings, trumpets, timpani and keyboard.",
    history:
      "Charles Jennens chose the words from the King James Bible and the Prayer Book psalms, and George Frideric Handel set them in about three weeks. It was first given in Dublin to raise money for charity and is still sung every Christmas and Easter.",
    listen: [{ kind: "play", file: "Messiah Hallelujah Chorus 1916.ogg", title: "Hallelujah chorus (1916 recording)", by: "Edison recording" }],
  },

  /* ---------------- 1750–1900 ---------------- */
  {
    id: "spirituals",
    name: "Spirituals",
    line: "gospel",
    era: "c19",
    at: 0.4,
    date: "18th–19th century; the Fisk Jubilee Singers toured from 1871",
    text: bible("exo", 8, 1, "Exodus 8:1 ('Let my people go')"),
    scale: { name: "Major pentatonic", notes: ["C4", "D4", "E4", "G4", "A4"], note: "Many spirituals use five-note melodies, sung with bent 'blue' notes." },
    instruments: "Voices, in call and response; hand-clapping and foot-stamping.",
    history:
      "Enslaved African Americans made the Bible's stories of Moses, Jordan and Elijah's chariot their own songs of faith and hope of freedom. Students of Fisk University took them to concert halls in America and Europe from 1871 to raise money for their school.",
    listen: [
      { kind: "play", file: "Go down Moses-Victor 19370-Marian Anderson.mp3", title: "Go Down, Moses (1924)", by: "Marian Anderson, arranged by H. T. Burleigh" },
      { kind: "play", file: "Swing Low, Sweet Chariot - Fisk Jubilee Singers (1909).mp3", title: "Swing Low, Sweet Chariot (1909)", by: "Fisk Jubilee Singers" },
    ],
  },
  {
    id: "sacred-harp",
    name: "Shape-note singing (The Sacred Harp)",
    line: "hymn",
    era: "c19",
    at: 0.65,
    date: "The Sacred Harp, 1844",
    textNote: "Hymns and psalms, many by Isaac Watts",
    scale: { name: "Four shapes for seven notes", notes: ["F4", "G4", "A4", "Bb4", "C5", "D5", "E5", "F5"], note: "Sung as fa, sol, la, fa, sol, la, mi, fa: each syllable has its own note-head shape." },
    instruments: "Voices alone, seated in a hollow square facing each other.",
    history:
      "Singing-school teachers in America printed notes in four shapes so anyone could sight-read. The Sacred Harp (1844) is still used at all-day 'singings' across the American South and beyond; the singing is loud, raw and open to all.",
    listen: [{ kind: "play", file: "Amazing grace 1922.ogg", title: "Amazing Grace (1922)", by: "Original Sacred Harp Choir" }],
  },

  /* ---------------- 1900–today ---------------- */
  {
    id: "hazzanut",
    name: "Cantorial song (hazzanut)",
    line: "jewish",
    era: "modern",
    at: 0.1,
    date: "its 'golden age' c. 1900–1950",
    textNote: "The synagogue prayers (Kol Nidre opens the Day of Atonement)",
    scaleNote: "Uses prayer modes (nusach) such as Ahavah Rabbah, whose wide step between the second and third notes gives it its yearning sound.",
    instruments: "A cantor's solo voice, sometimes with choir; on records, with orchestra.",
    history:
      "The cantor (hazzan) leads synagogue prayer in song, improvising on traditional modes. Early records made star cantors such as Yossele Rosenblatt famous far beyond their synagogues.",
    listen: [{ kind: "play", file: "Die Neuer 'Kol Nidre'-Victor 55197-Josef Rosenblatt.mp3", title: "Kol Nidre (1923)", by: "Yossele Rosenblatt" }],
  },
  {
    id: "gospel",
    name: "Gospel",
    line: "gospel",
    era: "modern",
    at: 0.3,
    date: "1930s (Thomas A. Dorsey's 'Precious Lord', 1932)",
    textNote: "New songs on Bible themes",
    scale: { name: "Major with blue notes", notes: ["C4", "D4", "Eb4", "E4", "G4", "A4", "Bb4", "C5"], note: "The flattened third and seventh come from the blues." },
    instruments: "Voices, piano, Hammond organ, later drums and bass.",
    history:
      "Thomas A. Dorsey, a blues pianist, joined the blues to church hymns in Chicago and is called the father of gospel music. He wrote 'Precious Lord, Take My Hand' after his wife and baby son died in 1932. Gospel later shaped soul, R&B and rock.",
  },
  {
    id: "rachmaninoff",
    name: "Rachmaninoff's All-Night Vigil",
    line: "byz",
    era: "modern",
    at: 0.15,
    date: "1915",
    text: bible("luk", 2, 29, "Luke 2:29-32 (Nunc dimittis)"),
    scaleNote: "Many movements are built on old Znamenny and other chant melodies.",
    instruments: "Unaccompanied choir, with very low basses.",
    history:
      "Sergei Rachmaninoff set fifteen texts of the Russian Orthodox vigil, using old chant melodies. He asked for his setting of the Nunc dimittis to be sung at his funeral.",
  },
];

/**
 * Lines between notes: [from, to, why, kind]. Without a kind, a line of influence (drawn solid, from the earlier to the
 * later). "parallel": traditions that met or ran side by side, not one descending from the other (drawn dashed).
 */
export type EdgeKind = "parallel";
export const EDGES: [string, string, string, EdgeKind?][] = [
  ["temple-psalmody", "second-temple", "the same psalms, sung again in the rebuilt Temple"],
  ["second-temple", "cantillation", "reading Scripture aloud in synagogue"],
  ["cantillation", "hazzanut", "synagogue song"],
  ["second-temple", "early-church", "the psalms carried into the church"],
  ["early-church", "ephrem", "Syriac-speaking churches"],
  ["ephrem", "romanos", "scholars see Syriac hymn forms behind the kontakion"],
  ["romanos", "octoechos", "Byzantine hymnody"],
  ["octoechos", "znamenny", "Byzantine chant came to Rus"],
  ["znamenny", "rachmaninoff", "old chant melodies in new choral music"],
  ["early-church", "ambrosian", "psalms and hymns in the Latin West"],
  ["ambrosian", "gregorian", "two Latin chant traditions side by side: Gregorian grew from Roman and Frankish chant, not from Milan's", "parallel"],
  ["gregorian", "hildegard", "chant"],
  ["gregorian", "organum", "new voices added over the chant"],
  ["organum", "machaut", "polyphony"],
  ["machaut", "palestrina", "polyphony"],
  ["palestrina", "monteverdi", "old style beside the new"],
  ["monteverdi", "messiah", "the Baroque"],
  ["gregorian", "luther-chorale", "Luther reworked some Latin chants as German hymns"],
  ["luther-chorale", "bach-passion", "chorales inside the Passion"],
  ["genevan", "watts", "from metrical psalms to English hymns"],
  ["watts", "sacred-harp", "Watts' hymns fill the Sacred Harp"],
  ["watts", "spirituals", "hymns lined out in Black churches"],
  ["spirituals", "gospel", "spirituals and blues became gospel"],
  ["rigveda", "samaveda", "Rig Veda verses set to melody"],
  ["rigveda", "pali-chant", "monks kept texts by memory, like Vedic reciters before them"],
  ["pali-chant", "fanbai", "both Buddhist; Chinese chant came from Indian and Central Asian monks, not from the Pali line", "parallel"],
  ["fanbai", "shomyo", "from China to Japan"],
  ["kagura", "gagaku", "kagura songs are part of the court repertoire"],
  ["alvars", "bhajan", "the bhakti movement spread north"],
  ["gurbani-kirtan", "bhajan", "the same age and the same devotion; hymns of the bhakti saints Kabir and Namdev are in the Guru Granth Sahib", "parallel"],
  ["mevlevi", "qawwali", "two Sufi traditions of listening (sama), in different orders and lands", "parallel"],
  ["qawwali", "gurbani-kirtan", "neighbours sharing ragas; Sheikh Farid's verses are in the Guru Granth Sahib", "parallel"],
  ["quran-recitation", "adhan", "the voice alone, calling and reciting"],
];

/** Every Commons recording played on the page (for scripts/build-sacred-commons.mts). */
export const AUDIO_FILES: string[] = NOTES.flatMap((n) => (n.listen ?? []).flatMap((l) => (l.kind === "play" ? [l.file] : [])));

export const noteById = new Map(NOTES.map((n) => [n.id, n]));
