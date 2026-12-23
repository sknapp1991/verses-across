/**
 * The Puranas shelf (roadmap item PU): public-domain English translations read from the Internet Archive's OCR.
 * The files under data/raw/<name>/ are data only (git-ignored): nothing in them is ever run.
 *
 *   markandeya  F. Eden Pargiter, "The Markandeya Purana, translated with notes" (Bibliotheca Indica, Asiatic Society
 *               of Bengal; Calcutta: Baptist Mission Press, 1904: the title page's own date). Scan: archive.org
 *               `cu31924022991974` (Cornell University Library copy). Read from its _djvu.xml (the OCR with word
 *               positions), so that footnotes (smaller type at the page foot), running heads and the verse numbers in
 *               the margin can be told from the text. → data/texts/markandeya-purana/pargiter-mp/mp/<canto>.json
 *               Cantos 1-137 in Pargiter's numbering, his canto titles; verse = paragraph (as the Vishnu Purana),
 *               speaker lines ("Markandeya spoke.") kept as the first line of their paragraph.
 *               Left out: preface, introduction, addenda and corrigenda, the canto summaries (italic), footnotes and
 *               their marks, running heads, the margin verse numbers, the index.
 *               Also left out: the appendix "Different ending" (canto 136 from another manuscript).
 *               OCR repairs: a fix table; footnote marks; b/h and ll/ff misreadings; and words that are no word
 *               here, settled by what other scans of the same 1904 printing read in the same place (SECOND; names are
 *               never taken from them). Accents (Márkandeya) are not in the OCR and are not restored; s' is Pargiter's
 *               ś and c' his ć, as the site's Vishnu Purana writes s'. The headings of cantos 17 and 130 are missing from the OCR and
 *               are set by scan page (MISSED).
 *               Hand corrections (HAND): words the rules could not settle, checked against the second scans, and the
 *               geography of cantos 57-58 and other badly read places typed from the page images of the main scan.
 *               Proofreading (Dec 2026): the output was aligned word by word against five independent OCRs of the same
 *               printing (SECOND + MP_COUNTS); every difference was settled by sense, by Pargiter's spelling of the name
 *               elsewhere, or on the page image, and written as MP_VOTE rows (HAND format, applied to the final text;
 *               MP_NO_VOTE=1 writes the text the rows were made against). A "^" in the OCR is s' or a dotted n/d as the
 *               word is attested; one spelling per word for s' and c' (as the Vishnu Purana's s'); the opening line of
 *               canto 1 (MP_OPENING); a last line at the page foot is no longer taken for a footnote; MP_NAMES and a
 *               last tidy pass (stray stops, quotes spaced off their words) run after the vote rows.
 *
 *   npx tsx scripts/import-puranas.ts markandeya
 *   npx tsx scripts/import-puranas.ts check markandeya    (every 8-word window of the output looked up in the download)
 */
import { access, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { resetVersion, ROOT, roman, writeChapter, type Verse } from "./lib/world";

const SCANS = { markandeya: "cu31924022991974", garuda: "cu31924023202819" } as const;
/** Other scans of the same 1904 printing: their OCR (plain text) settles words the main scan's OCR got wrong. */
const SECOND = { markandeya: ["dli.bengal.10689.924", "in.ernet.dli.2015.196011", "in.ernet.dli.2015.188841"], garuda: ["garudapuranam00duttgoog", "in.ernet.dli.2015.280084"] } as const;

async function scan(name: keyof typeof SCANS, ext: "xml" | "txt", id: string = SCANS[name]) {
  const file = path.join(ROOT, "data", "raw", name, `${id}_djvu.${ext}`);
  if (!(await access(file).then(() => true, () => false))) {
    const res = await fetch(`https://archive.org/download/${id}/${id}_djvu.${ext}`);
    if (!res.ok) throw new Error(`download ${id} ${ext}: ${res.status}`);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, Buffer.from(await res.arrayBuffer()));
  }
  return readFile(file, "utf8");
}

type Word = { l: number; r: number; t: string };
type Line = { words: Word[]; y: number; size: number };

const decode = (s: string) =>
  s.replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n))).replace(/&amp;/g, "&");

/** Rough width of a string in "average letters", so a line's type size can be read off its word boxes. */
const ems = (s: string) =>
  [...s].reduce((n, c) => n + (/[il.,;:'!|jI]/.test(c) ? 0.5 : /[tfr()\-"]/.test(c) ? 0.7 : /[mwMW—]/.test(c) ? 1.5 : /[A-Z]/.test(c) ? 1.3 : 1), 0);

function pages(xml: string): Line[][] {
  return xml.split("<OBJECT ").slice(1).map((o) =>
    [...o.matchAll(/<LINE>([\s\S]*?)<\/LINE>/g)].flatMap((m) => {
      const words: Word[] = [];
      let y = 0, width = 0, n = 0;
      for (const w of m[1].matchAll(/<WORD coords="(\d+),(\d+),(\d+)[^"]*"[^>]*>([^<]*)<\/WORD>/g)) {
        const t = decode(w[4]).trim();
        if (!t) continue;
        words.push({ l: Number(w[1]), r: Number(w[3]), t });
        y = Math.max(y, Number(w[2]));
        if (ems(t) >= 2) { width += Number(w[3]) - Number(w[1]); n += ems(t); }
      }
      return words.length ? [{ words, y, size: n ? width / n : 0 }] : [];
    }),
  );
}

const text = (l: Line) => l.words.map((w) => w.t).join(" ");
const quantile = (a: number[], q: number) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * q))] ?? 0;

// ─────────────────────────────────────────── Markandeya (Pargiter) ───────────────────────────────────────────

/** Two more independent OCRs of the 1904 printing (archive.org), used for word counts and the hand checks only. */
const MP_COUNTS = ["dli.ernet.233392", "the-markandeya-purana"];

/** A footnote's first line: its mark (* † ‡ § || ¶, which the OCR reads as t f J II % etc.) before a word. */
const NOTE_MARK = /^(\*|†|‡|§|¶|•|�|\||\^|\+|%|[tfJX$£]\s|II\s|1\[)/;

/** Body type size and line pitch over the whole book (set from the scan before any page is read). */
let BODY = { size: 22, pitch: 51 };
const median = (a: number[]) => quantile(a, 0.5);
function setBody(all: Line[][]) {
  const book = all.slice(46, 700);
  BODY = {
    size: quantile(book.flat().map((l) => l.size).filter(Boolean), 0.6),
    pitch: median(book.flatMap((p) => p.slice(1).map((l, i) => l.y - p[i].y)).filter((g) => g > 30 && g < 70)),
  };
}

/**
 * The page without its running head, its footnote block and signature numbers. The footnotes are at the foot, in
 * smaller type, set closer, after a wider gap (and, unless carried over from the page before, after a mark).
 */
function typeArea(page: Line[]) {
  let ls = page.filter((l) => !/^[\W\d_]{0,4}$/.test(text(l)) || l.words.length > 2);
  const h = ls[0];
  if (h) {
    const t = text(h);
    const upper = (t.match(/[A-Z]/g)?.length ?? 0) > (t.match(/[a-z]/g)?.length ?? 0);
    if (h.y < 250 || (h.y < 340 && !/^CANTd|^\W{0,3}Canto\b/.test(t) && (upper || /^\d{1,3}\b|\b\d{1,3}$/.test(t)))) ls = ls.slice(1);
  }
  // A running head the OCR read badly: the page's first line, set off from the text by a wider gap.
  if (ls[0] === h && h && ls[1] && h.y < 360 && ls[1].y - h.y > BODY.pitch * 1.15 && !/spoke|Canto/.test(text(h))) ls = ls.slice(1);
  for (let i = 0; i < ls.length; i++) {
    const rest = ls.slice(i);
    const gap = i === 0 ? Infinity : ls[i].y - ls[i - 1].y;
    const marked = NOTE_MARK.test(text(ls[i]));
    if (!marked && (gap <= BODY.pitch * 1.1 || ls[i].size > BODY.size * 0.99)) continue; // a full-size unmarked line is text
    // The rest of a word broken at the line before, or a last line set off from a marked note below it by a wider gap
    // than from the text above: text (a paragraph's short last line at the foot measures small).
    if (!marked && i > 0 && /[a-z]-$/.test(text(ls[i - 1])) && /^[a-z]/.test(text(ls[i]))) continue;
    if (!marked && ls[i + 1] && NOTE_MARK.test(text(ls[i + 1])) && ls[i + 1].y - ls[i].y > gap * 1.2) continue;
    // A speaker line further down: this is the text (a canto's italic summary looks like a footnote block).
    if (rest.some((l) => /^[A-Z].{0,40}\bspoke\s*[.:;]/.test(text(l)) && text(l).length < 45)) continue;
    // Without a mark, the block must be set close from its first line on (a text line is followed by a text line's gap).
    if (!marked && ls[i + 1] && ls[i + 1].y - ls[i].y >= BODY.pitch * 0.96) continue;
    const near = rest.slice(0, 5);
    const size = median(near.filter((l) => l.size).map((l) => l.size));
    const gaps = near.slice(1).map((l, k) => l.y - near[k].y);
    const pitch = gaps.length ? median(gaps) : BODY.pitch;
    const smallType = size < BODY.size * 0.935;
    const close = pitch < BODY.pitch * 0.935;
    if (median(rest.filter((l) => l.size).map((l) => l.size)) >= BODY.size * 0.97) continue;
    if ((smallType && close) || (marked && (smallType || close)) || (rest.length < 3 && marked && size < BODY.size * 0.96))
      return { lines: ls.slice(0, i), notes: rest };
  }
  return { lines: ls, notes: [] as Line[] };
}

/** Words only Pargiter's notes use: a note block that the type measure missed starts at the first such line. */
const NOTE_WORDS = /not in the dictionary|\bFor [a-z'-]{2,}.{0,40}\bread\b|\b(Calcutta|Bombay|Poona) (edition|Appendix)\b|Pur[a-z]na reads|M\.-Bh|Hari-V\b|-P\.,|\bInd\. Alt/;
function body(page: Line[]) {
  const b = typeArea(page);
  let at = b.lines.findIndex((l) => NOTE_WORDS.test(text(l)));
  if (at < 0) at = b.lines.length;
  // Lines of marks and glosses just above it, or at the foot: small type, set off or marked.
  while (at > 0) {
    const l = b.lines[at - 1];
    const off = at > 1 && l.y - b.lines[at - 2].y > BODY.pitch * 1.08;
    // (the rest of a word broken at the line above is text, however small it measures)
    const rest = at > 1 && /[a-z]-$/.test(text(b.lines[at - 2])) && /^[a-z]/.test(text(l));
    if (l.size && l.size < BODY.size * 0.9 && (NOTE_MARK.test(text(l)) || off) && !rest) at--;
    else break;
  }
  return { lines: b.lines.slice(0, at), notes: [...b.lines.slice(at), ...b.notes] };
}

/** A canto heading: "Canto V." centred (the running heads are "CANTO V."), with the OCR's readings of the word. */
const CANTO_WORD = /^\W{0,3}(Canto|CANTO|Oanto|Cahto|Casto|Caxto|Cakto|CANTd2|Oahto|CiNto|Ca\.nto|C\.iKTO(?: C)?)[\s.'"]*/;
/** Headings the OCR dropped altogether (checked on the page images): scan page → canto, above the page's first line. */
const MISSED: Record<number, number> = { 144: 17, 703: 130 };
const isCantoHead = (l: Line, i: number) => CANTO_WORD.test(text(l)) && text(l).length < 30 && !(i < 2 && l.y < 340 && /^CANTO /.test(text(l)));
const isSpoke = (s: string) => s.length < 60 && /^[A-Z'"].*\bspoke\s*[.:;,]?\s*\S{0,2}$/.test(s);
/** A margin verse number (or the OCR's version of one), left of the text column. */
const isNumber = (s: string) => /^[\dIlOoSri|.,'*]{1,4}$/.test(s) && !/^(I|Or?|So|is|Is)$/.test(s);

/** The site's own English word lists (word-frequency list plus the lookup dictionary and its forms). */
async function loadVocab() {
  const read = async (f: string) => JSON.parse(await readFile(path.join(ROOT, "data", "words", f), "utf8"));
  const en = await read("en.json");
  return new Set<string>([...Object.keys(await read("freq-en.json")), ...Object.keys(en.w), ...Object.entries<string>(en.f).flat()].map(String));
}

/** Slips checked against the page images or plain from the sense. */
/** Misreadings that are no word in this book: always the same printed word. */
const SLIPS: Record<string, string> = {"tte":"the","bo":"be","Garlio":"Garlic","Tama":"Yama","Tajus":"Yajus","Ms":"his","Mm":"him","Yisala":"Visala","Yidarbha":"Vidarbha","thoa":"thou","hut":"but","Yishnu":"Vishnu","Yedas":"Vedas","Yeda":"Veda","Yasishtha":"Vasishtha","Yenus":"Venus","Yindhya":"Vindhya","Yidyadharas":"Vidyadharas","Yasudeva":"Vasudeva","Yijaya":"Vijaya","Yisva":"Visva","bom": "born", "hy": "by", "vrho": "who", "wlio": "who", "witli": "with", "vnth": "with", "vrith": "with", "vdth": "with", "tliis": "this", "tliou": "thou", "liave": "have", "ivho": "who", "loho": "who", "tvho": "who", "ihe": "the", "tTie": "the", "ttiat": "that", "thtis": "thus", "thns": "thus", "thdr": "their", "jishis": "rishis", "jishi": "rishi", "yishis": "rishis", "yishi": "rishi", "fishi": "rishi", "risM": "rishi", "pshi": "rishi", "wliat": "what", "whicli": "which", "sucli": "such", "tJien": "then", "theni": "them", "ns": "us", "lishis": "rishis", "ariAy": "army", "froih": "from", "frona": "from", "fifom": "from", "fponj": "from", "amd": "and", "atod": "and", "laad": "and", "raany": "many", "ruen": "men", "toith": "with", "tvill": "will", "ivill": "will", "tuill": "will", "seekiiig": "seeking", "knowiug": "knowing", "caine": "came", "nanie": "name", "monent": "moment", "efBect": "effect", "iu": "in", "ruleri": "rulers", "btU": "but"};
const FIX: [RegExp, string][] = [
  [/Marka(?:94|Q|\^\^|[a-z]?9)eya'?/g, "Markandeya"],
  [/\bMarka[a-z]{0,4}eya\b|\bMark[a-z]{2,5}eja\b/g, "Markandeya"],
  [/\bHari(?:s'?|i|l|')?-?c['/l]?andra/g, "Haris'-c'andra"],
  [/\bS[vy]a-ro(?:c'|c|d|o|e'|o')is\b/g, "Sva-roc'is"], // Svarocis, the c accented (page 408) // Haris'-c'andra (Harishchandra), however the OCR splits it
  [/\b([Ss])pofee\b/g, "$1poke"],
  [/(?<=[a-z-])4(?=[a-z])/g, "a"], // "Su-d4man"
  [/(?<=[a-z])4(?=[\s),.;:!?]|$)/g, "a"], // "Lajj4"
  [/\b1he\b/g, "the"],
  [/\bihou\b/g, "thou"],
  [/\bKraTishtuki\b/g, "Kraushtuki"],
  [/(?<=\s)[bcdefghjklmnpqrstuvwxz](?=\s[a-z])/g, ""], // a stray speck read as a letter
  [/(?<=[a-z])U(?=[a-z])/g, "ll"], // "coUyrium"
  [/\baU\b/g, "all"],
  [/\bofE\b/g, "off"],
  [/^THE Markandeya PURANA\.\s*/i, ""],
  [/(?<=[a-z])J\b/g, ""], // a footnote mark read as J
  [/\byo who\b/g, "you who"],
  [/\ba\.nd\b/g, "and"],
  [/\btlie\b/g, "the"],
  [/j:\s?leased/g, "released"],
  [/\bThbu makiBst\b/g, "Thou makest"],
  [/\b([Vv])arlo(?:T|l)is\b/g, "$1arious"],
  [/\bsuffier\b/g, "suffer"],
  [/\btbe\b/g, "the"],
  [/\bMem\b/g, "Meru"],
  [/\bEa(?=[a-z'-])/g, "Ra"], // R read as E: "Eaja", "Eatri"
  [/\bE(?=a?ksha)/g, "R"],
  [/\bTai(?=s'?ya)/g, "vai"],
];

/**
 * The canto titles (Pargiter's, one per canto; the italic type they are set in OCRs badly, so they are written out here
 * from the OCR with its slips corrected, accents dropped as in the body). "" = the canto has no title line of its own.
 */
const TITLES = ["The Curse on Vapu", "The Birth of the Sparrows", "The Visit to the Vindhya Mountain", "The Incarnation of the four-formed God", "Indra's Transformations", "Baladeva's brahmanicide", "The Birth of the Sons of Draupadi", "The Story of Haris'-c'andra (continued)", "The Battle of the Maina and the Heron", "Conversation between a father and son", "Conversation between the father and son (continued)", "", "Conversation between the father and son (continued)", "Jada's narrative (continued): The conversation with Yama's officer", "Conversation between the father and son (continued)", "Anasuya's gain of a boon", "The Birth of Dattatreya", "Garga's speech", "The Episode of Dattatreya", "The Story of Kuvalayasva", "Kuvalayasva's marriage with Madalasa", "The story of Kuvalayasva (continued): Madalasa's death", "Kuvalayasva's visit to Patala", "The story of Kuvalayasva (continued): The Recovery of Madalasa", "The story of Kuvalayasva and Madalasa (continued)", "The story of Kuvalayasva (continued): The Education of his Sons", "The Education of the Sons (continued)", "The Education of the Sons (continued): Madalasa's Exhortation", "Madalasa's Exhortation (continued)", "Madalasa's Exhortation (continued)", "Description of the Parvana Sraddha", "The ordinance of the Sraddha", "The benefits to be obtained from the Voluntary Sraddhas", "Alarka's Education: The exposition of Virtuous Custom", "The education of Alarka (continued): An exposition of things permitted and forbidden", "The Story of Madalasa (concluded)", "The conversation between the Father and Son (continued): The discrimination of the Soul", "The conversation between the Father and Son (continued): A series of questions", "Yoga, or Religious Devotion", "The Yogi's bliss", "The Yogi's religious course", "Exposition of the word \"Om\" with regard to the Law of Religious Devotion", "An account of Ill Omens", "Jada's exposition in his conversation with his father (concluded)", "The Birth of Brahma", "The computation of Brahma's life", "The Creation from Prakriti and the Vikaras", "The Course of Creation", "The Course of Creation", "The mandate to the Yaksha Duhsaha", "The Offspring of Duhsaha", "The Creation and Appellations of the Rudras", "The Story of the Svayambhuva Manv-antara", "The description of Jambu-dvipa", "The Geography of Jambu-dvipa", "The Descent of the Ganges", "", "", "Description of the Earth continued", "The description of the Earth concluded", "The Story of the Brahman in the Svaroc'isha Manvantara", "About the Svaroc'isha Manvantara", "About the Svaroc'isha Manvantara", "About the Svaroc'isha Manvantara", "About the Svaroc'isha Manvantara", "About the Svaroc'isha Manvantara", "The Story of Svaroc'isha concluded", "A description of the Nidhis", "About the Auttama Manv-antara", "About the Auttama Manv-antara", "About the Auttama Manv-antara", "About the Auttama Manv-antara", "End of the Auttama Manv-antara", "About the Tamasa Manv-antara", "Raivata's Manv-antara", "The Sixth Manv-antara", "The Vaivasvata Manv-antara", "The Birth of Vaivasvata in the Savarnika Manv-antara", "The praise of Vaivasvata in the Savarnika Manv-antara", "The Savarnaka Manv-antara", "Commencement of the Devi-mahatmya: The slaughter of Madhu and Kaitabha", "The Devi-mahatmya: Slaughter of the army of the Asura Mahisha", "The Devi-mahatmya: The slaying of the Asura Mahisha", "The Devi-mahatmya: The Slaying of the Asura Mahisha concluded", "The Devi-mahatmya: The goddess' conversation with the Asura's messenger", "The Devi-mahatmya: The slaying of Sumbha and Nisumbha's general Dhumra-loc'ana", "The Devi-mahatmya: The slaying of Canda and Munda", "The Devi-mahatmya: The slaying of Rakta-vija", "The Devi-mahatmya: The slaying of Nisumbha", "The Devi-mahatmya: The slaying of Sumbha", "The Devi-mahatmya: The Eulogy of the Goddess", "The Devi-mahatmya: The slaying of Sumbha and Nisumbha concluded", "The Devi-mahatmya (concluded)", "The Raucya and future Manv-antaras", "The Story of Ruc'i", "The story of Ruc'i (continued)", "The bestowal of a boon by the Pitris in the Raucya Manv-antara", "The marriage of Malini and the conclusion of the Raucya Manv-antara", "Eulogy of Agni and fire", "The Fourteen Manv-antaras concluded", "The Announcement of the Genealogies", "The Majesty of the Sun", "Hymn to the Sun", "Praise of the Sun", "The Birth of Marttanda", "The paring down of the Sun's body", "Hymn to the Sun", "The Majesty of the Sun", "Praise of the Sun", "The Majesty of the Sun, concluded", "The guide to the genealogies", "The Story of Pushadhra", "Nabhaga's exploits", "Nabhaga's exploits", "", "The Exploits of Bhanandana and Vatsa-pri", "Khanitra's exploits", "Khanitra's exploits concluded", "Vivimsa's exploits", "Khaninetra's exploits", "Karandhama's exploits", "Avikshita's exploits", "Avikshita's exploits", "Avikshita's exploits", "Avikshita's exploits", "Avikshita's exploits", "Avikshita's exploits", "Marutta's exploits", "Marutta's exploits", "Marutta's exploits", "Marutta's exploits (concluded)", "Narishyanta's exploits", "Dama's exploits", "Dama's exploits", "Dama's exploits", "Dama's exploits: The slaying of Vapush-mat", "Conclusion"];

type Para = { lines: string[]; spoke?: string };

// BEGIN HAND
// Hand corrections, "canto:verse|as read|as printed", checked against the second scans and page images.
// An empty third field removes a footnote fragment. A row that no longer matches is reported.
const HAND = String.raw`
2:10|siinof|skin of
2:11|transcendant|transcendent
2:12|unpiercedby|unpierced by
3:14|performedfor|performed for
4:6|O brdhmans,|brahmans,
4:6|explanatidn."|explanation."
6:2|inhabited hj|inhabited by
6:2|cuefcoos,|cuckoos,
7:2|eair|fear
7:10|I vyill|I will
7:15|givda|given
7:15|ujifastening all|unfastening all
7:22|OyiLoble|noble
8:1|hrahmans!|brahmans!
8:5|agaia:|again
8:10|thia|this
8:15|hrahman|brahman
8:15|hrahman,|brahman,
8:16|eyeff.|eyes.
8:36|rememhers|remembers
8:39|tterefrom;|therefrom
8:40|boro|bore
8:48|consxinied|consumed
8:51|lafly iainted,|lady fainted,
8:54|ontcaste.|outcaste.
8:55|sonl|soul
8:61|approacked nigli|approached nigh
9:3|spote.|spoke.
10:8|brdhman,|brahman,
10:17|bums|burns
11:6|thinhing|thinking
12:5|wHch|which
15:16|pukkaia,|pukkasa,
15:22|the boming|the burning
15:23|where rom /aZZs|wherefrom falls
16:2|vrilt|wilt
16:10|suoh|such
16:10|per ecting|perfecting
16:20|aid ifell|and fell
16:20|oattght|caught
16:24|to thie|to the
17:2|brpiight|brought
17:2|btegteitteri|begotten
17:2|pbsaesiSor M|possessor of
17:2|predoniinated,|predominated,
17:2|snckcd Anasuya'e|sucked Anasuya's
17:2|darknesg ps'dominated;|darkness predominated.
17:3|Brahnia becaime|Brahma became
18:5|yotu?|your
18:9|sialess, O|sinless, O
18:15|ofi|off
18:17|these Bai-b tyas.|those Daityas.
19:5|andjwith|and with
19:5|hrahmans,|brahmans,
20:1|hvmself|himself
20:2|jprince,|prince,
20:8|indebtednees,|indebtedness,
21:11|blessedTvith|blessed with
21:19|throngh|through
22:1|obstaiole|obstacle
22:2|aTbOtit,|about,
22:6|Qther oompassipnate|other compassionate
23:11|ihere|there
23:15|nmnbei"|number
23:15|octavesj|octaves
23:18|the addha|the s'raddha
24:5|diviae;|divine
24:5|mnst|must
24:5|musie|music
25:3|noWe|noble
25:4|cMld|child
25:5|fiesh|flesh
25:5|eairth;|earth
26:2|aiquired|acquired
26:8|iaappropriate|inappropriate
26:9|aZZ-pervading|all-pervading
27:1|withthe|with the
28:5|hoase,|house,
28:6|nonrisli|nourish
29:3|ohlld,|child,
29:6|thetouse,|the house,
29:6|hali|bali
29:6|hali|bali
29:6|hali|bali
29:8|hrahman|brahman
29:8|gniest;|guest
29:9|hrahmans; o|brahmans; o
29:9|brihman:|brahman:
29:10|adequatej|adequate
29:12|fcoth.|both
29:12|TegetaMes|vegetables
30:4|fromdeoay,'|from decay,'
30:6|iraddha|sraddha
31:5|be J. unsttllied|be unsullied
31:5|&addhas,|sraddhas,
31:6|iraddha|sraddha
31:10|whoias|who has
31:10|who kmwsthe|who knows the
31:10|yerses whieh|verses which
31:13|hrdhmans|brahmans
31:14|pitria;|pitris.
32:2|iurmerio|turmeric
32:3|kadTis,|kadus,
32:5|srdddhas|sraddhas
33:2|&addhas|sraddhas
34:17|diralge|divulge
34:39|slioiild escliew|should eschew
34:39|proMbited vegetalDles.|prohibited vegetables.
34:46|holdup|hold up
34:60|acr cording|according
35:1|thoTi|thou
35:2|lear ther,|leather,
35:5|vTith|with
35:8|rices' ood|rice-food
35:19|hrahman|brahman
36:1|kiag.|king.
37:6|out tJie|out the
39:1|mnkti|mukti
42:2|liead,|head,
43:7|fhinks|thinks
44:4|wlien lie|when he
44:7|liaving|having
45:2|hrahmans?|brahmans
46:2|itssK,|itself,
46:4|prepondera ting in|preponderating in
46:7|maJce|make
47:9|bytranquillity,|by tranquillity ,
49:2|trath,|truth,
49:11|theii Veir|their very
49:12|SufEering|Suffering
49:13|sesamnm,|sesamum,
50:10|oyer|over
50:14|anothert|another!
50:17|BrahmS|Brahma
50:17|sTiall be|shall he
50:19|iudras,|sudras,
50:20|brdhman|brahman
50:20|dvyas, O|dvijas,
51:3|froHLDnhsaha,|from Duhsaha.
51:13|foodff Bhould|food should
51:15|tJiem,|them
51:20|contemptuouB,|contemptuous,
51:20|greatTnoral dnties.|great moral duties.
51:26|beguilesj|beguiles
52:3|wifej;|wife
53:15|conntries.|countries.
54:5|sky consecutivelytt|sky consecutively
54:6|treej|tree
55:3|monntains|mountains
55:4|hins|hills
55:6|djeeds, O|deeds,
57:23|O hrahman.|brahman.
59:1|agres|ages
59:3|are ofishoots|arts offshoots
59:10|Kurri, O hrahman.|Kurm, O brahman.
60:2|quafE|quaff
60:3|llavrita,.|Ilavrita,
61:7|hpre|here
61:8|charmiiD!|charming
61:8|charmiog!|charming
61:9|fhe|The
61:9|ijito|into
61:9|heir hfeart draVW|her heart drawn
61:9|iriiinediately|immediately
61:9|d6Sp(iSB mei|despise me
61:9|t6-day|to-day,
61:12|brdhman|brahman
62:1|brdhman,|brahman,
62:1|brdhman|brahman
62:1|snch|such
62:2|O brihman,|brahman,
62:6|VarlitLini|Varuthini
62:7|spok©:|spoke
63:3|fearj "|fear; "
63:7|deyoured?"|devoured
63:7|willihe|will the
63:13|speeohless|speechless
68:3|oausefe|causes
68:9|pi aces,|places
68:9|makda|makes
69:7|ofi|off
69:20|tliat thou|that thou
69:21|wlien|when
70:10|goto|go to
70:13|brihman|brahman
71:4|sliall I|shall
72:6|tliee|thee
72:7|kitig|king
72:8|tliee and|thee and
72:21|highrsouled|high-souled
72:24|ludra|Indra
73:2|mnnis:|munis
74:1|gav6 tim|gave him
74:1|tliat|that
74:7|regaiaing|regaining
74:10|naunis,|munis,
75:1|borii|born
75:8|hisjhermitage, O|his hermitage,
75:17|fiahi|rishi
76:3|embraoest|embracest
76:10|braliman.|brahman.
76:13|liim worthy|him worthy
76:19|veiy|very
77:5|deigu|deign
77:7|SaSjna|Sanjna
77:10|honse,|house,
77:10|Snn nnderstood the|Sun understood the
77:10|ansterities,|austerities,
77:10|hnsband|husband
78:2|thou.:9|thou
80:1|rauni,|muni,
80:1|wlioevet|whoever
80:1|characterize thiif|characterize their
81:11|destraction,|destruction,
81:11|naore|more
85:3|perpettially!|perpetually
85:9|revference!|reverence!
85:15|firmtt|firm
86:3|theDaityas,|the Daityas,
88:2|enragedj|enraged
89:5|O evil-soaled!|O evil-souled!
89:7|amyriad|a myriad
90:5|muuis;|munis
91:4|uniyerse!|universe!
91:4|the nniyerse!|the universe!
92:1|pestilenoe,|pestilence,
92:1|annibilation|annihilation
92:2|isfferoe|is fierce
93:2|vaitya, O|vaisya,
94:2|sliall|shall
96:1|irato'|into
96:3|whos6|whose
96:4|srdddha;|sraddha;
96:4|nnto|unto
97:2|dAJoell|dwell
97:6|iraddha,|sraddha,
99:8|fieryj|fiery J
99:9|J4ta-vedas,|Jita-vedas,
99:10|black-pathedT|black-pathed j
99:11|forll|for
100:1|tlius|thus
100:3|sacriiice,|sacrifice,
100:8|gttru|guru
102:1|disconuected,|disconnected,
102:2|upwaids|upwards
104:5|pitfis,|pitris,
104:7|npon,|O brahman.
105:2|O brihman,|brahman,
106:4|O brdhman.|brihman.
106:11|spolce:|spoke:
106:16|tinie,|time,
107:1|thei|the
107:2|asunderj|asunder
108:5|pitjis.|pitris.
109:1|thovL tast|thou hast
109:3|rigMeousness.|righteousness.
109:7|arriVe/or|arrive for
109:7|vaiious|various
109:9|dyijas|dvijas
109:10|ftiendly|friendly
109:11|ungneiits|unguents
109:11|offer' mgs,|offerings,
109:11|O brdhmsin.|brahman.
109:12|ffiva,|S'iva,
110:12|lordj|lord
113:3|bodj'.|body.
113:4|authoritj',|authority,
113:8|attacli|attach
113:11|vaisyaj|vaisya
116:6|slmlt|shalt
116:14|vforldLfmally.|world finally.
116:19|ntes|rites
117:4|afiEliction!|affliction
117:4|goodfor|good for
117:5|hrdhmans|brahmans
117:11|puroliitas|purohitas
120:2|mB."|me."
121:4|/oes.|foes.
122:1|attaiined farue|attained fame
122:4|teas.|was.
123:2|noWy|nobly
123:2|smotej|smote
123:2|graspedhis|grasped his
124:1|single-AandJec?|single-handed
124:1|thata|that a
124:1|maidenB,|maidens
124:2|ifight.|fight.
124:2|l8e,|else,
124:2|mbjected|subjected
124:2|vanqiuiished Iby|vanquished by
124:2|ibMch|which
124:4|aJbaolute:|absolutely
124:4|ther|there
124:4|te wy|be my
125:1|maj|may
126:3|ont|out
126:4|asnd"|and
126:5|set-her fce|set her free,
126:5|dellvmng|delivering
126:6|rashinig onwaocds,|rushing onwards,
126:6|pnnce|prince
126:9|sonl[|soul
128:1|-wliile|while
128:1|beclotided'|beclouded
128:1|tefes|tears
128:1|assfembled Grandharvas|assembled Gandharvas
128:3|sMll|skill
128:3|BhargaTa,|Bhargava,
128:5|Karandhamia iad|Karandhama had
128:5|epxth|earth
128:5|oneelse.|one else.
128:8|thusj O|thus,
129:2|itiade ihtbxibated|made intoxicated
129:2|gfoiis beciame|gods became
129:2|receiveid.;'|received
129:2|saiththis|saith this
129:2|hecausethou|because thou
130:4|has givien|has given
130:4|tyrath wH!h-has|wrath which has
130:4|fid|fixed
130:6|weafi6n|weapon
131:18|aiidmay|and may
131:22|hii|his
132:3|iinweariedly,|unweariedly,
132:5|priesthopd;|priesthood
133:8|authorit'.|authority.
133:9|strtmg|strung
133:12|lut|but
134:1|wdth|but
134:4|hitn!"|him!
134:6|siwipfe|simple
136:3|ilarkandeya|Markandeya
137:8|becoine|become
1:3|oi primd|of prima
1:3|his hrahmanicide|his brahmanicide
2:9|nwmely Vapu|namely Vapu
2:12|mMst|must
3:12|our teifor visible|our terror visible
3:17|strategetieal|strategetical
3:20|irnist|must
4:2|oue|one
4:5|kave|have
6:1|PandaTas."|Pandavas."
6:2|treest|trees
6:2|'c#io myrobalans.|beleric myrobalans.
6:2|o'ampakaB,ll|campakas,
6:2|vanjnla|vanjula
6:2|treesj:|trees:
6:2|plieasants,|pheasants,
6:2|bypriyapiitras,|priyaputras,
6:2|ohakor.|chakor.
6:2|ohakor|chakor
6:2|WcdlichA.|Wallichii.
6:2|onomatopoeons|onomatopoeous
6:4|shieldrakes|sheldrakes
6:5|famalies,|families,
7:7|dxdy|duly
7:23|bees dxLiikt|bees drink
8:4|fadeless|in
8:6|iny|my
8:10|2-5|Hearing
8:38|bnmingground,|burning-ground,
8:40|wiads. Ha|winds. He
8:40|slie|she
8:40|nae!'|me!'
9:7|disfiipated|dissipated
10:1|cstus|foetus
10:1|transcendant|transcendent
13:4|oamplior.|Purusha.
14:2|deadful|dreadful
14:3|oilier|other
15:6|sesamumj|sesamum
15:12|"AnH|"And
15:12|iudra|Sudra
15:16|wten|when
16:3|ignoranee,|ignorance,
16:20|het|her husband was taken
16:20|gfoiind'; and|ground; and
16:21|"Be fiot|"Be not
17:2|ohmg|change
17:2|fown|form
17:2|inqamato|incarnate;
17:3|Oattatreyt, iva wag boyn|Dattatreya, Siva was born
18:4|beeti deprived|been deprived
18:16|"fhe|"The
19:5|oS|off
20:10|excedingly|exceedingly
20:10|slcy|sky
21:6|RasAtala.|Rasatala.
21:9|"KuTalayaYa|"Kuvalayasva
21:12|klisa grass,|kusa grass,
22:1|ex-perienc6|experience
22:1|ijhem.' Then|them.' Then
22:1|feon|son
22:4|KuvalayaSva,|Kuvalayasva,
22:4|2Q|20
22:6|wers|were
23:2|migJit 'mean,|might mean,
23:3|sakfi!"|sake!"
23:4|I J6|I
23:8|dissatified;|dissatisfied;
23:11|iA.ree|three
23:11|pakasamsthaJJ|pakasamstha
23:15|the fotir-fold todya. This|the four-fold todya. This
23:19|lovelyteethed|lovely-toothed
23:20|WhateverisminejricheSjCarriageSjgarmentSj&c.jthat|Whatever is mine, riches, carriages, garments, &c., that
23:25|(xHi thy|art; thy
23:25|satisfaotion|satisfaction
24:1|banquetted.|banqueted.
24:15|illxision, though|illusion, though
25:2|beautiful-waisted vjife,|beautiful-waisted wife,
26:9|cnislied|crushed
26:12|husband, apoke|husband, spoke
26:12|the holy festiyala!|the holy festivals!
27:2|pollcy,|policy,
28:3|Liberality Btudy, saerificfr,|Liberality, study, sacrifice,
28:3|tneroliaiidise,|merchandise,
28:3|jowc|four
28:5|gxiXu.|guru
29:3|svahi.,|svaha,
29:3|thei destruction,|their destruction,
29:8|gtiest respectfnlly|guest respectfully
29:12|ehsnld|should
29:12|fragmmbs|fragments
29:12|tHe|the
29:12|dOgs|Dogs
29:12|lt)# oiste meii|low caste men
29:12|the VilTa-devas|the Visva-devas
31:1|pinda ofBered|pinda offered
31:5|wed by fhem|used by them
31:5|dyijas, whether|dvijas, whether
31:12|srMdha|sraddha
31:12|iavitation.; aH|invitation; and
31:14|Vailvadevika mawiras.|Vaisvadevika mantras.
32:2|gayalj|gayal
32:2|ihjeiv|their
32:3|seedj kovidaraff|seed, kovidara
32:3|lentilsttt|lentils
32:3|H carrots, T[1[ If|carrots,
32:3|jiiices,|juices,
32:3|iild|should
32:12|kiugPuriiravas.|king Pururavas.
32:12|khicliree|khichree
32:12|Visva-deTas|Visva-devas
32:12|juiee, buffalo-beef,|juice, buffalo-beef,
32:12|diYine foodX|divine food
33:2|hdddha|sraddha
33:2|A'sMdM;|Ashadha;
33:3|irdddhas|sraddhas
34:15|vnse|wise
34:16|ittoutli|teeth
34:27|fseces during illnesst|faeces during illness
34:46|cere|sacrificial
34:46|mth|with
34:50|wba|who
34:62|Read karyaln|Read karyam for k&ryam.
35:10|naan|man
35:15|but a (idra|but a Sudra
35:19|ekoddishta irdddha|ekoddishta sraddha
37:6|paiii, he|pain, he
37:7|Remove afiliction|Remove affliction
37:9|elementa; what welfare|elements; what welfare
38:4|dnstless, thomless groye|dustless, thornless grove
39:5|covet- 24;|covet-
40:2|vitse,|vitae,
40:4|embarass|embarrass
40:4|engulplis the|engulphs the
41:6|fhese oblations|these oblations
44:8|ajxA. perceiving|and perceiving
45:2|the bhtirloka,|the bhur-loka,
45:5|prodnction,|production,
45:5|ascertainahle by|ascertainable by
45:6|modem, nnknowable.|modern, unknowable.
45:10|BucTi are|Such are
45:11|threej|three
45:14|Son.1,|Son,
46:2|permeant|permanent
47:11|The" mukhya"|The "mukhya"
47:11|anugraha";|"anugraha";
48:2|lawt,|law,
48:4|infusedj|infused
48:9|lossJJ|loss
48:13|vairlipa saman,|vairupa saman,
48:13|ratra verse-t|ratra verse.
48:16|factsft|facts
49:7|sukshma,|houses
49:7|angula|sukshma,
49:8|karvatakas, J|karvatakas,
49:8|ghoshaSjIT|ghoshas,
49:8|dro5ii-mBkha.|drona-mukha.
49:8|wHch abonnds with. Madras|which abounds with S'udras
49:8|graina,|grama,
49:10|whichj|which
49:12|cts comprising|as comprising
49:12|chick-pea and hempj|chick-pea and hemp
49:13|grass, kuruvindatt|grass, kuruvinda
49:13|iA.ese|these
49:14|ploughiag.|ploughing.
50:7|through austeii ties.|through austerities.
50:7|DakshiBa,|Dakshina,
50:10|ShelT|She
50:12|(111|(ill
50:15|4)1"|"Thou
50:17|foddf|food
50:17|wealthj|wealth
50:18|ballookcarts|bullock-carts
50:18|thoit shalt,|thou shalt,
50:19|Vais'vadeVa|Vaisvadeva
50:24|lotus-bom|lotus-born
51:5|15-|a
51:6|ktisa|kusa grass.
51:13|upj, along|up, along
51:13|markslf|marks
51:15|physicianlT|physician
51:21|tJkti|Ukti
51:28|wliicli|which
51:28|suddenj|sudden
53:4|aocording|according
53:9|ont for|out for
53:10|24!|24.
53:16|happrness|happiness
54:6|tJie|the
54:7|jambu ivee produces|jambu tree produces
54:7|Jambu-m61a, O|Jambu-mula, O
55:6|oharming;|charming;
56:3|bullbannered|bull-bannered
56:5|lalie Maha-bhadra;|lake Maha-bhadra;
57:14|tliose which|those which
57:23|variant mdiS of j'witd|various kinds of wild
59:6|distinguislied Iby|distinguished by
59:9|C'and-Et-dviI,- arid iiett|C'andra-dvipa, and next
60:1|cbritiiient Kini-purusha|continent Kimpurusha
61:7|peaeooksas|peacocks
61:7|euoboog,|cuckoos,
61:8|aild|and
61:9|4-nd Varrithini|And Varuthini
61:9|thdtlgM,|thought,
61:9|riidst|rudest
61:9|fasdinaAiil|fascinating
61:9|appelatance?|appearance?
61:9|NigsiU;|Nagas;
61:10|forin. Now|form. Now
61:20|O Vartithini; smc|O Varuthini; one
62:1|dakravakas.|cakravakas.
62:5|slenderwais|slender-waisted
62:5|ThOu|Thou
63:2|sky vyith|sky with
63:7|apalling|appalling
63:7|-3.4|Save me!
63:8|Sva-ro(5is|Sva-rocis
64:2|ofEei'|offer
65:3|hen-(5akra-vaka|hen-cakravaka
65:3|woTJiere|women
66:1|hen-cakra-vSka|hen-cakravaka
66:2|the famoas|the famous
66:8|Sva-ro(5is|Sva-rocis
67:1|sotis, who|sons, who
67:2|Vipa-cit. tTrja,|Vipascit. Urja,
67:2|his ManT-antara|his manvantara
68:2|MahapadiSia,|Mahapadma,
68:5|Bidbi vrlio|Nidhi who
68:7|percttssion;|percussion;
68:8|afiecr|affec-
69:1|SvayambhuTa|Svayambhuva
69:2|son of Su-riici, famoas,|son of Su-ruci, famous,
69:8|a8|as
69:14|tJttana-pada's|Uttana-pada's
69:22|UtpaMvataka|Utpalavataka
70:11|nrnnis|munis
70:14|vian,|man,
71:2|that muni, aad|that muni, and
71:7|viy mother,"brought|my mother," brought
72:7|submissive uiito me.|submissive unto me.
72:10|UdJeshasa,|Rakshasa,
72:17|?6|26
72:21|ullorbed|full-orbed
72:22|exoeU. lent limbs;|excellent limbs;
74:1|teas|was
74:2|distinguislied,|distinguished,
74:7|uuattainable|unattainable
74:10|high-souled cMc?|high-souled child
74:13|-57|57
74:13|T4masa's|Tamasa's
75:11|htit|but
75:22|Deav fafclier! Why|Dear father! Why
75:24|uiy|my
76:4|atiy self-interest|any self-interest
76:5|c?w7(Z.|child.
76:10|wliich mother shall|which mother shall
76:12|O brahman rialii?|O brahman?
77:1|Visva-karman's illiiBtriousr daiagliter,|Visva-karman's illustrious daughter,
77:4|Shadow-SaSjna|Shadow-Sanjna
77:5|go tliott|go thou
77:6|&3|the
77:7|atteiition|attention
77:9|tmtli|truth
77:10|hononied by|honoured by
79:4|KiirfiBlia,|Karusha,
79:5|O brdlimaii,|O brahman,
80:1|meff|me
80:1|Manus, S vayambhuva|Manus, Svayambhuva
80:2|lishisft|rishis
81:3|vaifya,|vaisya,
81:3|liiy|my
81:5|tiot entertain|not entertain
81:7|Yfithoui producing submissireness|without producing submissiveness
81:8|selfishness loMch|selfishness which
81:8|whole universel|whole universal
82:1|Yi,jL|Vayu,
82:2|enefgy; and it|energy; and it
82:3|-33 arose,|arose,
82:5|impassabla|impassable
85:9|S'arVani,|S'arvani,
85:41|springiog|springing
86:5|'anda!|C'anda!
86:5|lion striken down,|lion stricken
88:1|Kdlakeyas,1f|Kalakeyas,
88:2|ofreat soldiers. C'andika,|great soldiers. C'andika,
88:6|wheii|when
89:6|ffumbha approaching|S'umbha, approaching,
89:7|Ni Kumbha, regainingconsciousness,|Ni-s'umbha, regaining consciousness,
90:5|AmbikA|Ambika
91:27|1% O|! O
91:33|deatroyst|destroyest
92:1|naM|man
92:1|S'feis jpoem o/ my|this poem of my
92:1|who ig|who is
92:2|The tjshi spoke-1|The rishi spoke:
92:4|35- All this|All this
93:1|vaitya|vaisya
93:5|thou liast|thou hast
94:5|gi'oiipB.|groups.
95:2|svaha'|'svaha'
96:4|sVadha|svadha
96:4|botindless|boundless
96:4|sublimfe|sublime
96:4|full moonj|full moon,
97:3|syoke:|spoke:
97:3|hff|he
97:3|tmto|unto
99:1|psliis,|rishis,
99:9|consumes fc them,|consumest them,
99:9|kshaua;|kshana;
99:11|iAee|thee
99:11|Protect?0 thou|Protect thou
100:6|rae|me
100:9|SaDktandana,|Sanktandana,
100:10|whea|when
101:6|Tapo-ZoJfca,|Tapo-loka,
102:2|unionft|union
102:4|tlip|the
104:5|be revenence!|be reverence!
106:2|tlioii must|thou must
106:6|SaioM)-Sanjna,|Shadow-Sanjna,
106:12|S4|and
106:12|AiOT|him
106:14|togetlicf|together
106:17|ffod|god
106:17|dawm|down.
107:1|hymllj|hymn,
107:2|unweariedl", O|unwearied, O
107:2|pureft|pure
108:1|beautir|beauti-
108:5|hitaj hg|him, he
109:3|namfued Bajya-vardhana; he,|named Rajya-vardhana;
109:5|changes hefall|changes befall
109:8|tJwe, O|thee, O
109:9|mast be doBo here?"|must be done here?"
109:9|iar|for
109:11|there enriohed|there enriched
109:12|sl|sky
109:12|diffictdt|difficult
109:12|BrahmS's body,|Brahma's body,
110:3|cmd|and
110:6|me continnally, O|me continually, O
110:9|other snljects,|other subjects,
110:12|ihia poem|this poem
112:1|"Be graciius,|"Be gracious,
113:3|usedj with|used with
113:5|consult their gurusl|consult their gurus
113:8|righteousnessj|righteousness
113:8|bylaw.|by law.
114:8|vei|very
115:3|KTipa-vatI"|Kripa-vati"
115:3|througli|through
115:4|whatj|what
115:4|undertalce|undertake
116:1|herspeech|her speech
116:8|risTii,|rishi,
117:3|unparalled gratification|unparalleled gratification
117:4|peoplebeinformedof|people be informed of
117:5|puroMta|purohita
117:6|yet ihak es|yet he makes
117:11|deityj|deity
117:11|brother kingB,|brother kings,
119:6|cattleheeping|cattle-keeping
120:1|astonishraent, thus|astonishment, thus
120:7|iMS|thus
120:9|toj|my
121:4|aocompanied|accompanied
121:4|wMcTi|which
122:5|daughterVara chose him|daughter chose him
122:6|a single tnan,|a single man,
122:6|thi. dory vainly|this story vainly
123:2|thatalso|that also
123:3|as iliy|as thy
124:1|weak-minde(3-|weak-minded-
124:1|foesj|foes
124:2|Sedhs'r touehing the|father touching the
124:2|Sach, shiow|such, show
124:4|fast in tSie|fast in the
124:4|wt flpSf|not for
124:4|mifld-. Vtat|mind. What
124:5|thila'|thus
124:7|beautectusbrowed|beauteous-browed
124:13|07-ned|adorned
126:3|mle|rule
126:4|esentied oS hj|carried off by
126:5|father's 16t-daaghter-in-law?|father's 16 daughter-in-law?
126:6|aliye; otherwise|alive; otherwise
126:6|24)|4
126:7|"WelL|"Well
126:8|iL-ho|who
126:11|34-|34
127:1|iow mett|now met
127:7|ibe|the
127:9|thieliead|the head
128:1|The fciragf'|The king
128:1|hiinseM|himself
128:3|guni, O brahman.|guru, O brahman.
128:5|iellov-kings; hftving safeguarded|fellow-kings; having safeguarded
128:5|goingt|going
128:5|womanj|woman
128:6|filjom the fiither.|from the father.
129:2|appropriately, wtereat|appropriately, whereat
129:2|goldenm6iintaiiiTunjavatis|golden mountain Munjavat is
129:2|contieticm,|connexion,
129:2|dri'|on
129:2|(5/ ifeem|of them
129:2|gift8."1f,|gifts.
129:2|nott|not
129:2|PatSla|Patala
129:2|inauguratidn|inauguration
129:2|seristwl|sensual
129:2|witholding protection|withholding protection
130:2|shcZi|such
130:3|fm-|for
130:4|kingsppk':,,,|king spoke:
130:7|topj:|took
130:7|Jia.8te;|haste
131:1|thsegej|there
131:1|sojj-'"|son's
131:1|AviksMt,|Avikshit,
131:1|-7|7
131:1|-8|8
131:6|1-1|14
131:15|lire tmniohisted|lie unmolested
132:3|is noi|not
132:3|strive nnappalledly?|strive unappalledly?
132:5|twice-born hrdhman|twice-born brahman
132:5|iwicebom|twice-born
132:6|millionst|millions
133:1|his strengtli;|his strength;
133:1|fronj Babhni,|from Babhru,
133:2|Now theMadra|Now the Madra
133:6|ordained for;24 kshatriyas,|ordained for kshatriyas,
133:6|vaisyas, sfidras|vaisyas, sudras
133:7|fmms of marriage|forms of marriage
133:8|bondj|bond
133:12|scymitart|scymitar
134:4|VapusTi-mat|Vapush-mat
134:6|viy|my
135:1|nurighteousj|unrighteous
137:8|rrmn|man
137:10|thii Piirdna|this Purana
137:11|leings, he|beings, he
14:33|the" niouse."|the mouse."
31:6|fe-addhas|sraddhas
31:6|perishes ia|perishes in
79:4|Vasu-mats'—ttese|Vasu-mat:—these
126:6|eiril-minded DasSiva,—"Eelease|evil-minded Danava,—"Release
128:3|hini.|him.
131:14|righteomsness.|righteousness.
126:5|Howin|How in
126:5|16 daughter-in-law?|daughter-in-law?
6:2|kars'ikdras,|karnikaras,
6:2|cliakors|cakors
58:24|*|And these very constellations are situated in these places, O brahman. These places, which have been mentioned in order, undergo calamity when these their constellations are occulted, and gain ascendancy, O brahman, along with the planets which are favourably situated. Of whichever constellation whichever planet is lord, both the constellation and the corresponding country are dominated by it; at its ascendancy good fortune accrues to that country, O best of munis. Singly all countries are alike; fear or prosperity comes to people according as either arises out of the particular constellation and planet, O brahman. The thought, that mankind are in a common predicament with their own particular constellations when these are unfavourable, inspires fear. Along with the particular planets there arises from their occultations an unfavourable influence which discourages exertion. Likewise the development of the conditions may be favourable; and so when the planets are badly situated it tends to produce slight benefit to men and to themselves with the wise who are learned in geography. When the particular planet is badly situated, men even of sacred merit have fear for their goods or cattle-pen, their dependants, friends or children or wife. Now men of little merit feel fear in their souls, very sinful men feel it everywhere indeed, but the sinless never in a single place. Man experiences good or evil, which may arise from community of region, place and people, or which may arise from having a common king, or which may arise peculiarly from himself, or which may arise from community of constellation and planet. And mutual preservation is produced by the non-malignity of the planets; and loss of good is produced by the evil results which spring from these very planets, O lordly brahman.
58:25|*|I have described to thee what is the position of the Tortoise among the constellations. But this community of countries is inauspicious and also auspicious. Therefore a wise man, knowing the constellation of his particular country and the occultation of the planets, should perform a propitiatory rite for himself and observe the popular rumours, O best of men. Bad impulses both of the gods and of the Daityas and other demons descend from the sky upon the earth; they have been called by sacred writings "popular rumours" in the world. So a wise man should perform that propitiatory rite; he should not discard the popular rumours. By reason of them the decay of corrupt traditional doctrine befits men. Those rumours may effect the rise of good and the casting off of sins, also the forsaking of wisdom, O brahman; they cause the loss of goods and other property. Therefore a wise man, being devoted to propitiatory rites and taking an interest in the popular rumours, should have the popular rumours proclaimed and the propitiatory rites performed at the occultations of planets; and he should practise fastings devoid of malice, the praise-worthy laudation of funeral monuments and other objects of veneration, prayer, the homa oblation, and liberality and ablution; he should eschew anger and other passions. And a learned man should be devoid of malice and shew benevolence towards all created things; he should discard evil speech and also outrageous words. And a man should perform the worship of the planets at all occultations. Thus all terrible things which result from the planets and constellations are without exception pacified with regard to self-subdued men.
58:26|*|This Tortoise described by me in India is in truth the adorable lord Narayana, whose soul is inconceivable, and in whom everything is established. In it all the gods have their station, each resorting to his own constellation. Thus, in its middle are Agni, the Earth, and the Moon, O brahman. In its middle are Aries and the next two constellations; in its mouth are Gemini and the next constellation; and in the south-east foot Cancer and Leo are situated; and in its side are placed the three signs of the zodiac, Leo, Virgo and Libra: and both Libra and Scorpio are in its south-west foot; and at its hinder part is stationed Sagittarius along with Scorpio; and in its north-west foot are the three signs Sagittarius and the next two; and Aquarius and Pisces have resorted to its northern side; Pisces and Aries are placed in its north-east foot, O brahman.
58:27|*|
58:28|sign's' of|signs of
58:28|are' Occulted|are occulted
58:28|ritual'.|ritual.
7:26|cursedthem—"Te|cursed them—"Ye
6:2|CUT|or the chakor. As the chakor
6:3|*|
6:4|^|
52:11|See Canto L, verses 22-25. See Canto L, verses 22-25. lie|he
52:11|^|
126:1|MarkaQdeya|Markandeya
46:1|KrausHtuki|Kraushtuki
75:29|MarkandLeya|Markandeya
126:6|arrows. 4 Then|arrows. Then
126:11|34 After|After
131:1|to 7 the hermitage and bit|to the hermitage and bit
131:6|14 When|When
22:4|him 20 to|him to
72:17|26 The brahman|The brahman
74:13|57 The Satyas|The Satyas
53:10|seventh. 24. And|seventh. And
97:6|and 2-4 sublime|and sublime
131:1|O 8 king|O king
96:1|miaidea;he, illu minated|maiden he, illuminated
1:1|Vishnti's|Vishnu's
1:1|rapt—-may|rapt—may
34:62|*|
65:3| See canto Ixviii. Kala-hamsi; see page note.|
65:4|^|
39:4|They, are|They are
39:4|CUT|Pranayama. A-pana
39:5|^|
14:33|tiger-lite|tiger-like
100:3|grace ia|grace in
100:8|Aiigas|Angas
100:8|Upaiigas|Upangas
101:3|The San|The Sun
102:3|the Rid,|the Ric,
103:7|Tlioii|Thou
104:2|Takshas|Yakshas
104:4|Kaiyapa|Kas'yapa
104:12|kuvera|Kuvera
105:1|the San|the Sun
105:3|Thnn|Then
105:4|carried oh|carried off
106:2|Tet thou|Yet thou
106:2|thou mast|thou must
106:9|Since lam|Since I am
106:9|a Tjioi/er|a mother
106:12|and and|and
106:16|trumpetsr.and|trumpets and
108:2|Avins|As'vins
108:2|Rev&,nta|Revanta
108:5|fafher's|father's
109:5|childliood's|childhood's
109:5|i/iere|there
109:7|heat days|best days
109:8|An(i|And
109:9|Givii|Giving
109:9|some o/|some of
109:9|the Sim|the Sun
110:5|in Tier|in her
110:6|Tnoment|moment
110:6|will Iheii|will then
111:1|aud|and
112:1|Pdshadhra|Pushadhra
112:1|foi-ward|forward
113:2|th-class|thy class
113:2|are wo,|are we,
113:3|ai'e|are
113:7|pi-ince's|prince's
114:1|hinges son|king's son
114:4|vei-ily|verily
114:8|was T born|was I born
114:8|Afterwards lie|Afterwards he
114:8|Save vie!|Save me!
115:1|nshi's|rishi's
115:4|Since tho a|Since thou
116:5|Vidiiratha|Viduratha
116:12|heard c that|heard that
116:12|I mil|I will
117:2|he-gotten|begotten
117:6|will he of|will be of
117:11|a'ud|and
119:2|this hing,|this king,
119:5|Kshnpa's|Kshupa's
120:9|in troth|in truth
121:4|the ting,|the king,
122:4|the Rarth|the Earth
124:1|T Awsij|Away
124:2|Arikehit|Avikshit
124:2|her o& some|her on some
124:4|togethere|together
124:4|is ther herein|is there herein
124:5|tliy|thy
124:6|i&r|for
124:8|jn.a,y|may
124:12|Approacbing|Approaching
125:1|from ih|from thy
125:1|part n/|part of
125:3|Mdhi-guardians|Nidhi-guardians
125:3|Lakstmi|Lakshmi
125:5|a-pply tis|a-pply his
125:7|penance as being|penance is being
125:11|have T,|have I,
126:1|wild hoars|wild boars
126:3|then lie|then he
126:3|J)anu's|Danu's
126:4|I ani|I am
126:5|or how j'ss&e|or how is she
126:6|liver I"|live!"
126:6|shower pf|shower of
126:6|Ddnaxa|Danava
126:6|from hia|from his
126:7|Rarandhama's|Karandhama's
126:7|"Ghoose|"Choose
126:11|If aga|Naga
126:11|Basatala|Rasatala
126:11|ITagas|Nagas
127:6|a the prince|as the prince
127:9|Mhgs|kings
128:1|fathei-'s|father's
128:1|the throng|the throne
128:1|Fortiinate|Fortunate
128:3|intent ofi|intent on
128:5|to he done|to be done
128:5|I, heing|I, being
112:2|hrahman% was|brahman was
129:2|Q brdhman|O brahman
39:4|covet- ousness|covetousness
129:2|twice-born brdhmans with|twice-born brahmans with
129:2|twice-borii brdhmans|twice-born brahmans
129:2|as Zorgresse|as largesse
129:2|uieans'of austerities,'|means of austerities,
129:2|to 'thee|to thee
129:2|A hing must|A king must
129:2|trouble! in the wm-k|trouble in the work
129:2|thei-e is|there is
129:2|summit an carried|summit and carried
129:2|king' si territory|king's territory
129:2|who Have to|who have to
129:2|Fui'ther|Further
29:12|rs'la, tionB and|relations and
51:18|Dve3hani|Dveshani
60:3|sun, of he conBtellationa|sun, of the constellations
61:7|the.9ripp, of|the cries of
63:7|delay thy being devoured Seeing|delay thy being devoured? Seeing
84:12|strength, well-restrained|strength, O well-restrained
104:5|kingdom o plants|kingdom of plants
109:5|did be, lady|did so, lady
129:2|fi-om the N'agas has thus be-S'/ fallen|from the Nagas has thus befallen
129:2|while! thou|while thou
2:11|Santanu.to|Santanu to
6:2| ir plantain| plantain
6:2|jasmines,! parijata|jasmines, parijata
6:2|kovidaras,l mandaras,l[ and|kovidaras, mandaras, and
7:1|iiam,ed|named
23:23|th.ej|they
34:5|the ] I next|the next
34:42|m.uoh|much
47:8|causation,-]- next|causation,—next
47:9|tranquillity , and|tranquillity, and
48:11|swift[ horses|swift horses
49:12|c'inaka,JJmasha|c'inaka, masha
49:12|masura,[l[ the|masura, the
49:12|kulatthaka,ttt adhaka|kulatthaka, adhaka
54:3|m.ornntain|mountain
63:10|y et this|yet this
70:6|such as [ am|such as I am
76:2|prattle]]|prattle
85:10|things,[(|things,
94:4|nights j the gi-oups|nights; the groups
96:4|A]'ya-pa|Ajya-pa
99:9|sacrifice,l.|sacrifice.
99:10|yellow-.eyed, red-.necked, black-pathed j consumer|yellow-eyed, red-necked, black-pathed consumer
99:1|, Hear next|Hear next
106:5|to ] Sanjna' command|to Sanjna's command
114:6|spoke r|spoke.
114:8|very y much|very much
119:4|oa,itle-]ceeping|cattle-keeping
119:6|ca,itle-keeping|cattle-keeping
124:2|set free[|set free
127:5|w,arriage|marriage
130:2|. So saying|So saying
130:2|Saiiiya,rtaka|Samvartaka
131:15|itt,unis|munis
132:3|goes.to|goes to
132:3|a:king|a king
133:1|os'efl,emies|of enemies
133:9|F ] Fife on|! Fie on
134:1|festival was held m|festival was held in
137:6|perish fhereh]i,|perish thereby,
57:2|JBharata|Bharata
57:3|*|Markandeya spoke.\nHear from me the nine divisions of this country Bharata; they must be known as extending to the ocean, but as being mutually inaccessible. They are Indra-dvipa, Kas'erumat, Tamra-varna, Gabhasti-mat, and Naga-dvipa, Saumya, Gandharva, and Varuna; and this is the ninth dvipa among them, and it is surrounded by the sea. This dvipa is a thousand yojanas from south to north. At its east end are the Kiratas, and at the west the Yavanas. Within it dwell brahmans, kshatriyas, vais'yas and s'udras, O brahman. They accomplish their purification with the occupations of sacrifice, meditation, trade, &c.; and they seek their mutual business through these occupations, and they gain Svarga or final emancipation from existence, merit and sin then.
57:4|*|The seven mountain ranges in it are Mahendra, Malaya, Sahya, S'ukti-mat, the Riksha mountains, and Vindhya, and Paripatra. And there are other hills besides them in thousands, which are situated near them. Their summits are broad and lofty, and are delightful and spacious;—Kolahala, and Vaibhraja, Mandara, the hill Durdura, Vata-svana, and Vaidyuta, Mainaka, and Svarasa, Tunga-prastha, Naga-giri, Roc'ana, the hill Pandara, the hill Pushpa, Dur-jayanta, Raivata, and Arbuda, Rishyamuka, and Gomanta, Kuta-s'aila, Krita-smara, and S'ri-parvata, and Kora, and other mountains in hundreds. By them the people, both Mlecchas and Aryas, are mingled together according to their divisions.
57:5|*|The chief rivers of which those people drink, hear them from me duly. Ganga, Saras-vati, Sindhu, and C'andra-bhaga also, and Yamuna, and S'ata-dru, Vitasta, Iravati, Kuhu, Go-mati, and Dhuta-papa, Bahuda, and Dris'ad-vati, Vi-pasa, Devika, Rankshu, Nis'c'ira, and Gandaki, and Kaus'ika are the rivers which flow from the slopes of Hima-vat, O brahman. The Veda-smriti, Veda-vati, Vritra-ghni, and Sindhu, Venva, and Anandini also, Sada-nira, and Mahi, Para, C'arman-vati, Nupi, Vidis'a, and Vetra-vati, S'ipra, and Avarni also are known as those connected with the Paripatra mountains.
57:6|*|The S'ona, and Maha-nada, Narmada, Su-ratha, Adri-ja, Mandakini, and Das'arna, and C'itra-kuta also, C'itrotpala, and Tamasa, Karamoda, Pis'ac'ika, and Pippali-s'roni also, Vi-pas'a, the river Vanjula, Sumeruja, S'ukti-mati, S'akuli, Tridiva in regular order, Vega-vahini also flow from the slopes of the Vindhya Mountains.
57:7|*|The S'ipra, Payoshni, Nir-bindhya, Tapi, and Nishadha-vati, Venya, and Vaitarani, Sinibali, Kumud-vati, Karatoya, Maha-gauri, and Durga, and Antah-s'ira; those rivers flow from the slopes of the Riksha Mountains, have holy waters and are bright.
57:8|*|
57:9|*|The Godavari, Bhima-ratha, Krishna, and another Venya, Tunga-bhadra, Suprayoga, Vahya, and the river Kaveri; these noble rivers issue from the slopes of the Sahya Mountains.
57:10|*|The Krita-mala, Tamra-parni, Pushpa-ja, Sutpala-vati; these are rivers which rise in the Malaya Mountains, and have cool water.
57:11|*|And the Pitri-soma, and Rishi-kulya, Ikshuka, and Tridiva, Langulini, and Vams'a-kara are known to spring from the Mahendra Mountains.
57:12|*|The Rishi-kulya, and Kumari, Manda-ga, Manda-vahini, Kripa, and Palas'ini are known to spring in the S'ukti-mat Mountains.
57:15|*|The Matsyas, and As'vakutas, and Kulyas, the Kuntalas, the people of Kas'i, and the Kos'alas, and the Atharvas, and Arka-lingas, and the Malakas, and Vrikas; these are well known generally as the peoples who inhabit the Central Region.
57:16|*|Now along the northern half of the Sahya mountains that region, in which the river Godavari flows, is a delightful one compared even with the whole earth; Go-vardhana is the charming city of the high-souled Bhargava race. The North-western peoples are these—The Vahlikas and the Vatadhanas, and the Abhiras, the Kala-toyakas, and the Aparantas, and the S'udras, the Pallavas, C'arma-khandikas, Gandharas, and Gabalas, the Sindhus, Sauviras, and Madrakas, and the people who dwell along the S'atadru, the Kalingas, the Paradas, the Hara-bhushikas, the Matharas, and the Bahu-bhadras, the Kaikeyas, the Das'a-malikas, and the settlements of Kshattriyas, and the families of Vais'yas and S'udras.
57:17|*|The Kambojas, and the Daradas, and the Varvaras, the Harshavardhanas, and the C'inas, the Tukharas are the populous races of men outside.
57:18|*|And the Atreyas, the Bharadvajas, and Pushkalas, the Kus'erukas, the Lampakas, the S'ulakaras, the C'ulikas, and the Jagudas, and the Aupadhas, and the Animadras, and the races of Kiratas, the Tamasas, and the Hamsa-margas, the Kas'miras, and the Tunganas, the S'ulikas, and the Kuhakas, the Urnas, and Darvas; these are the peoples of the Northern countries.
57:19|*|Hear from me the peoples who inhabit the Eastern countries. The Adhrarakas, the Mudakaras, the Antar-giryas, the Vahir-giras, and the Pravangas also, the Rangeyas, the Manadas, the Mana-vartikas, the Brahmottaras, the Pravijayas, the Bhargavas, the Jneya-mallakas, and the Prag-jyotishas, and the Madras, and the Videhas, and the Tamra-liptakas, the Mallas, the Magadhas, the Go-mantas, are known as the peoples in the East. Now the other peoples who dwell in the Southern Region are the Pundras, and Kevalas, and Go-langulas also, the S'ailushas, and Mushikas, the Kusumas, the Nama-vasakas, the Maha-rashtras, Mahishakas and Kalingas on all sides, Abhiras, and Vais'ikyas, Adhakyas, and the S'avaras, the Pulindas, the Vindhya-mauleyas, the people of Vidarbha and the Dandakas, the Paurikas, and the Maulikas, the As'makas, Bhoga-vardhanas, Naishikas, Kuntalas, Andhas, Udbhidas, Vana-darakas; these are the peoples of the countries of the Southern region. Hear from me the names of the Western peoples. The Suryarakas, the Kalibalas, and the Durgas, and the Anikatas, and the Pulindas, and the Suminas, the Rupapas, and the Svapadas, and the Kurumins, and all the Kathaksharas, and the others who are called Nasikyavas, and the others who live on the north bank of the Narmada, the Bhiru-kac'c'has, and the Maheyas, and the Sarasvatas also, and the Kas'miras, and the Su-rashtras, and the Avantyas, and the Arbudas also. These are the Western peoples.
57:20|*|
57:21|*|Hear the inhabitants of the Vindhya Mountains. The Sarajas, and Karushas, and the Keralas, and Utkalas, the Uttamarnas, and the Das'arnas, the Bhojyas, and the Kiskindhakas, the Tos'alas, and the Kos'alas, the Traipuras, and the Vaidis'as, the Tumburas, and the Tumbulas, the Patus, and the Naishadhas, Annajas, and the Tushti-karas, the Virahotras, and the Avantis. All these peoples dwell on the slopes of the Vindhya Mountains.
57:22|*|Next I will tell thee also the names of the countries which rest against the Mountains. The Niharas, and the Hamsa-margas, the Kurus, the Gurganas, the Khasas, and the Kunta-pravaranas, the Urnas, the Darvas, the Sakritrakas, the Tri-gartas, and the Galavas, the Kiratas, and the Tamasas.
57:23|conformation. ] On|conformation. On
57:23|Biuler|Ruler
57:23|It has' various|It has various
57:23|immovable"things|immovable things
57:23|Evenjamong|Even among
57:23|men an the|men on the
57:23|who ai-e eager|who are eager
58:1|*|Kraushtuki spoke.\nAdorable Sir! Thou hast duly declared Bharata to me, its rivers, mountains, countries, and the people who inhabit it. But thou didst previously make mention of the Tortoise, who is the adorable Vishnu, in Bharata; I desire to hear fully about his position.
58:2|*|What position does he, the god Janardana, occupy in his form of the Tortoise? And how are weal and woe indicated thereby to mankind according to the position of his face and of his feet? Expound all that about him.
58:3|*|Markandeya spoke.\nWith his face looking eastwards the adorable Tortoise-formed god takes his position, when he approaches this nine-portioned country Bharata, O brahman. The constellations are arranged all about him in nine divisions, and the countries also, O brahman. Hear duly from me which they are.
58:4|*|The Veda-mantras, the Vimandavyas, the S'alvas, and the Nipas, and the S'akas, and the Ujjihanas, my child, the Ghosha-sankhyas, and the Khas'as, the Sarasvatas, the Matsyas, the S'urasenas, and the people of Mathura, the Dharmaranyas, the Jyotishikas, the Gaura-grivas, the Gudas and the As'makas, the Vaidehakas, and the Panc'alas, the Sanketas, the Kankas and Marutas, the Kala-kotisas, and Pashandas, and the inhabitants of the Paripatra mountains, the Kapingalas, Kururvahyas, and the Udumbara people, and the Gajahvayas—these are in the middle of the Tortoise as he lies within the water.
58:5|*|
58:6|*|To these people, who dwell in his middle, the three constellations, Krittika, Rohini and Saumya, reveal weal and woe, O brahman.
58:7|*|The hills Vrisha-dhvaja, and Anjana, Jambv-akhya, and Manavac'ala, Surpa-karna, Vyaghra-mukha, Kharmaka, and Karvatas'ana; these hills, the people of Mithila, the S'ubhras, and the Vadana-danturas, and the C'andres'varas also, and the Khas'as, and the Magadhas, the Prag-jyotishas, and the Lauhityas, the cannibals who dwell on the sea-coast; the hills Purnotkata, Bhadra-gaura, and Udaya-giri; and the Kas'ayas, the Mekhalamushtas, the Tamaliptas, the Eka-padapas, the Vardhamanas, and the Kos'alas are situated in the Tortoise's face.
58:8|*|The three constellations Raudra, Punar-vasu, and Pushya are situated in its face.
58:9|*|Now these are the countries which are situated in the Tortoise's right fore foot: listen while I mention them, O Kraushtuki. The Kalingas, the Bangas, and the Jatharas, the Kos'alas, and the Mrishikas, and the C'edis, and the Urdhva-karnas, the Matsyas and others who dwell on the Vindhya mountains, the Vidarbhas, and the Narikelas, the Dharma-dvipas, and the Elikas, the Vyaghra-grivas, the Maha-grivas, the bearded Traipuras, the Kaiskindhyas, and the Haima-kutas, the Nishadhas, the Kataka-sthalas, the Das'arnas, the naked Harikas, the Nishadas, the Kakulalakas, and the Parna-s'avaras,—these all are in the right fore foot.
58:10|*|
58:11|*|The three constellations A-s'lesha, and Paitrya and the First Phalgunis have their station in the right fore foot.
58:12|*|Lanka, and the Kalajinas, the S'ailikas, and the Nikatas, and those who inhabit the Mahendra and Malaya Mountains and the hill Durdura, and those who dwell in the Karkotaka forest, the Bhrigu-kac'c'has, and the Konkanas, and the Sarvas, and the Abhiras who dwell on the banks of the river Veni, the Avantis, the Dasa-puras, and the Akanin people, the Maha-rashtras, and Karnatas, the Gonarddhas, C'itra-kutakas, the C'olas, and the Kolagiras, the people who wear matted hair in Kraunc'a-dvipa, the people who dwell by the Kaveri and on mount Rishyamuka, and those who are called Nasikyas, and those who wander by the borders of the S'ankha and Sukti and other hills and of the Vaidurya mountains, and the Varic'aras, the Kolas, those who inhabit C'armapatta, the Gana-vahyas, the Paras, those who have their dwellings in Krishna-dvipa, and the peoples who live by the Surya hill and the Kumuda hill, the Aukhavanas, and the Pis'ikas, and those who are called Karma-nayakas, and those who are called the Southern Kaurushas, the Rishikas, the Tapasas'ramas, the Rishabhas, and the Simhalas, and those who inhabit Kanc'i, the Tilangas, and the peoples who dwell in Kunjara-dari and Kac'c'ha, and Tamra-parni,—such is the Tortoise's right flank.
58:13|*|And the constellations, the Last Phalgunis, Hasta and C'itra are in the Tortoise's right flank.
58:14|*|And next is the outer foot. The Kambojas, and Pahlavas, and the Badava-mukhas, and the Sindhus and Sauviras, the Anartas, the Vanita-mukhas, the Dravanas, the Sargigas, the S'udras, the Karna-pradheyas, and Varvaras, the Kiratas, the Paradas, the Pandyas and the Paras'avas, the Kalas, the Dhurtakas, the Haimagirikas, the Sindhu-kalaka-vairatas, the Saurashtras, and the Daradas, and the Dravidas, the Maharnavas—these peoples are situated in the right hind foot.
58:15|*|And the Svatis, Vis'akha and Maitra are the three corresponding constellations.
58:16|*|The hills Mani-megha, and Kshuradri, and Khanjana, and Asta-giri; the Aparantika people, and Haihayas, the S'antikas, Vipras'astakas, the Kokankanas, Panc'adakas, the Vamanas, and the Avaras, the Tarakshuras, the Angatakas, the S'arkaras, the S'alma-ves'makas, the Guru-svaras, the Phalgunakas, and the people who dwell by the river Venu-mati, and the Phalgulukas, the Ghoras, and the Guruhas, and the Kalas, the Ekekshanas, the Vaji-kes'as, the Dirgha-grivas, and the C'ulikas, and the As'va-kes'as, these peoples are situated in the Tortoise's tail.
58:17|*|And so situated also are the three constellations Aindra, Mula, and Purva Ashadha.
58:18|*|The Mandavyas, and C'andakharas, and As'vakalanatas, and the Kunyataladahas, the Stri-vahyas, and the Balikas, and the Nri-simhas who dwell on the Venu-mati, and the other people who dwell in Valava, and the Dharma-baddhas, the Alukas, the people who occupy Uru-karma—these peoples are in the Tortoise's left hind foot.
58:19|*|Where also Ashadha and S'ravana and Dhanishtha are situated.
58:20|*|The mountains Kailasa, and Hima-vat, Dhanush-mat, and Vasu-mat, the Krauncas, and the Kurus and Vakas, and the people who are called Kshudra-vinas, the Rasalayas, and the Kaikeyas, the Bhoga-prasthas, and the Yamunas, the Antar-dvipas, and the Trigartas, the Agnijyas, the Sardana peoples, the As'va-mukhas also, the Praptas, the long-haired C'ividas, the Daserakas, the Vata-dhanas, and the S'ava-dhanas, the Pushkalas, and Adhama Kairatas, and those who are settled in Taksha-s'ila, the Ambalas, the Malavas, the Madras, the Venukas, and the Vadantikas, the Pingalas, the Mana-kalahas, the Hunas, and the Kohalakas, the Mandavyas, the Bhuti-yuvakas, the S'atakas, the Hema-tarakas, the Yas'o-matyas, and the Gandharas, the Khara-sagara-ras'is, the Yaudheyas, and the Dasameyas, the Rajanyas, and the S'yamakas, and the Kshema-dhurtas have taken up their position in the Tortoise's left flank.
58:21|*|And there is the constellation Varuna, there the two constellations of Praushtha-pada.
58:22|*|And the kingdom of the Yenas and Kinnaras, the country Pras'upala, and the country Kic'aka, and the country of Kas'mira, and the people of Abhi-sara, the Davadas, and the Tvanganas, the Kulatas, the Vana-rashtrakas, the Sairishthas, the Brahma-purakas, and the Vana-vahyakas, the Kiratas and Kaus'ikas and Anandas, the Pahlava and Lolana peoples, the Darvadas, and the Marakas, and the Kurutas, the Anna-darakas, the Eka-padas, the Khas'as, the Ghoshas, the Svarga-bhaumanavadyakas, and the Hingas, and the Yavanas, and those who are called C'ira-pravaranas, the Tri-netras, and the Pauravas, and the Gandharvas, O brahman. These people are situated in the Tortoise's north-east foot.
58:23|*|And the three constellations, the Revatis, As'vi-daivatya and Yamya, are declared to be situated in that foot and tend to the complete development of actions, O best of munis.
57:23|Bhdrata|Bharata
57:23|seed, brahman.|seed, O brahman.
57:23|cannot do! "Those|cannot do!" Those
`;
// END HAND

// "*" replaces the whole verse (empty drops it), "^" joins the verse to the one before, "CUT" drops all from a phrase on.
function hand(canto: number, verses: Verse[], table: string = HAND) {
  for (const row of table.split("\n")) {
    if (!row.startsWith(`${canto}:`)) continue;
    const [at, was, now = ""] = row.split("|");
    const i = verses.findIndex((x) => x.v === at.split(":")[1]);
    const verse = verses[i];
    if (!verse || (was !== "*" && was !== "^" && was !== "CUT" && !verse.t.includes(was))) console.log(`  hand correction did not apply: ${row}`);
    else if (was === "*") verse.t = now.replace(/\\n/g, "\n");
    else if (was === "^") {
      const prev = verses.slice(0, i).reverse().find((x) => x.t)!;
      prev.t = prev.t.endsWith("-") ? prev.t + verse.t : `${prev.t} ${verse.t}`;
      verse.t = "";
    } else if (was === "CUT") verse.t = verse.t.split(now)[0].trim();
    else verse.t = verse.t.replace(was, () => now).replace(/ {2,}/g, " ").trim();
  }
  verses.splice(0, verses.length, ...verses.filter((x) => x.t).map((x, i) => ({ v: String(i + 1), t: x.t })));
}

/** The word repairs both books use: the word lists, the other scans' readings and the OCR's usual letter swaps. */
async function repairs(name: keyof typeof SCANS, count: Map<string, number>, keep?: (w: string) => boolean) {
  const vocab = await loadVocab();
  const seen = (w: string) => count.get(w) ?? 0;
  const known = (w: string) => {
    const x = w.toLowerCase();
    // the lists hold head words: allow the regular endings
    return vocab.has(x) || [/s$/, /es$/, /ed$/, /d$/, /ing$/, /ly$/, /est$/].some((re) => re.test(x) && x.length > 4 && vocab.has(x.replace(re, "")));
  };

  // Cross-reading: for each "word before / word after" pair, what the other scans read between them.
  const others: Map<string, Map<string, number>>[] = [];
  const elsewhere = new Map<string, number>(); // how often the other scans read each word
  for (const id of SECOND[name]) {
    const m = new Map<string, Map<string, number>>();
    const w = (await scan(name, "txt", id)).replace(/[-¬]\s*\n\s*/g, "").match(/[A-Za-z0-9']+/g) ?? [];
    for (const x of w) elsewhere.set(x, (elsewhere.get(x) ?? 0) + 1);
    for (let i = 1; i + 1 < w.length; i++) {
      const k = `${w[i - 1].toLowerCase()} ${w[i + 1].toLowerCase()}`;
      let e = m.get(k);
      if (!e) m.set(k, (e = new Map()));
      e.set(w[i], (e.get(w[i]) ?? 0) + 1);
    }
    others.push(m);
  }
  const good = (w: string) => known(w.replace(/'s$/, "")) || seen(w) >= 4 || (elsewhere.get(w) ?? 0) >= 5;
  const near = (a: string, b: string) => {
    // edit distance, to take only readings of the same printed word
    let row = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1].toLowerCase() === b[j - 1].toLowerCase() ? 0 : 1));
      row = next;
    }
    return row[b.length] <= Math.max(1, Math.floor(Math.max(a.length, b.length) * 0.34));
  };
  const tally = { crossed: 0 };
  /** Replace a doubtful token by what another scan reads between the same neighbours. */
  const cross = (t: string) => {
    const tok = [...t.matchAll(/[^\s—]+/g)];
    let out = "", at = 0;
    for (let i = 1; i + 1 < tok.length; i++) {
      const [, pre, w, post] = /^([^A-Za-z0-9]*)(.*?)([^A-Za-z0-9]*)$/.exec(tok[i][0]) ?? [];
      // Names are left as this scan reads them: the other scans misread the Sanskrit ones just as often. So are
      // S'-words and compounds. Only a small-letter word that is no word, or one with a broken character, is looked up.
      const broken = /[^A-Za-z'.-]|[a-z][A-Z]|[a-z]\.[a-z]/.test(w ?? "");
      if (!w || /^S'|^\d+$/.test(w) || keep?.(w) || (!broken && (good(w) || !/^[a-z']+$/.test(w)))) continue;
      if (broken && /^[A-Z]/.test(w) && /-|'/.test(w)) continue;
      const bare = (x: string) => (x.match(/[A-Za-z0-9']+/g) ?? [""]);
      const k = `${bare(tok[i - 1][0]).at(-1)!.toLowerCase()} ${bare(tok[i + 1][0])[0].toLowerCase()}`;
      // Two other scans must read the same word there (one is enough when this reading is plainly broken).
      const votes = new Map<string, number>();
      for (const m of others) for (const x of new Set(m.get(k)?.keys())) if (x !== w && known(x) && near(w, x)) votes.set(x, (votes.get(x) ?? 0) + 1);
      const [best, n] = [...votes].sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
      if (n < 2 && !broken) continue;
      if (!best || (/^[A-Z]/.test(w) && !/^[A-Z]/.test(best))) continue;
      if (!best) continue;
      if (process.env.CROSSLOG) console.log(`cross ${w} -> ${best}`);
      out += t.slice(at, tok[i].index) + pre + best + post;
      at = tok[i].index + tok[i][0].length;
      tally.crossed++;
    }
    return out + t.slice(at);
  };

  const word = (w: string) => {
    // A capital inside or closing a small-letter word ("cHief", "graciousnesS").
    if (/^[A-Za-z][a-z]*[a-z][HCSWVB][a-z]*$/.test(w)) {
      const v = w[0] + w.slice(1).toLowerCase();
      if (known(v) && seen(v) >= 2) return v;
    }
    // A footnote mark read as a letter and glued to the word before it ("Yakshaf", "godsJ").
    if (/[a-z][fJ]$/.test(w) && !known(w) && seen(w) <= 2 && (known(w.slice(0, -1)) || seen(w.slice(0, -1)) >= 3)) return w.slice(0, -1);
    // b read as h or h as b ("hehold", "tbe"): only when the word as read is no word and the swap gives a common one.
    if (!known(w) && seen(w) <= 3 && /[bh]/i.test(w)) {
      for (let i = 0; i < w.length; i++) {
        const c = w[i];
        const d = c === "h" ? "b" : c === "b" ? "h" : c === "H" ? "B" : "";
        if (!d) continue;
        const v = w.slice(0, i) + d + w.slice(i + 1);
        if (known(v) && seen(v) >= 5) return v;
      }
    }
    // ll read as U, ff as fE or S, k as Tc ("aU", "sufEer", "oS", "sTcill").
    if ((!known(w) && seen(w) <= 3) || /[a-z]U|fE/.test(w)) {
      for (const [re, to] of [[/U/g, "ll"], [/fE/g, "ff"], [/fiE/g, "ffl"], [/S/g, "ff"], [/Tc/g, "k"], [/ii/g, "u"], [/m/g, "rn"]] as [RegExp, string][]) {
        const v = w.replace(re, to);
        if (v !== w && known(v) && seen(v) >= 2 && /^.[a-z'-]*$/.test(v)) return v;
      }
    }
    return w;
  };

  const join = (ls: string[]) => {
    let out = "";
    for (const l of ls) {
      const m = /([A-Za-z]+)-$/.exec(out);
      const n = /^([A-Za-z]+)/.exec(l);
      if (m && n) {
        const j = (m[1] + n[1]).toLowerCase();
        const keep = /^[A-Z]/.test(n[1]) || (!vocab.has(j) && vocab.has(m[1].toLowerCase()) && vocab.has(n[1].toLowerCase()));
        out = keep ? out + l : out.slice(0, -1) + l;
      } else out = out ? `${out} ${l}` : l;
    }
    return out;
  };

  return { vocab, seen, known, cross, word, join, tally };
}

async function markandeya() {
  const all = pages(await scan("markandeya", "xml"));
  setBody(all);
  const start = all.findIndex((p) => p.some((l) => /REVERENCE TO THE ADORABLE/.test(text(l))));
  const cantos: { title: string; paras: Para[]; page: number }[] = [];
  const invocation: string[] = [];
  let state: "invocation" | "title" | "summary" | "text" = "invocation";
  let prevShort = false;
  for (let p = start; p < all.length; p++) {
    if (cantos.length > 100 && all[p].slice(0, 4).some((l) => /\bINDEX\b/.test(text(l)))) break;
    const { lines } = body(all[p]);
    if (!lines.length) continue;
    // The text column of this page: left edge of the running lines, right edge of the justified ones.
    const lefts = lines.map((l) => l.words[isNumber(l.words[0].t) && l.words.length > 1 ? 1 : 0].l);
    const left = quantile(lefts, 0.3);
    const right = quantile(lines.map((l) => l.words[l.words.length - 1].r), 0.75);
    if (lines.some((l) => /DIFFERENT ENDING/.test(text(l)))) break; // another manuscript's ending of canto 136
    if (MISSED[p]) {
      cantos.push({ title: "", paras: [], page: p });
      if (MISSED[p] !== cantos.length) console.log(`  missed heading ${MISSED[p]} (page ${p}) falls at canto ${cantos.length}`);
      state = "summary"; // past the title line: wait for the speaker line or verse 1
    }
    for (const [li, l] of lines.entries()) {
      const s = text(l);
      if (/End of the M.rka.*Pur/.test(s)) break;
      if (isCantoHead(l, li) && l.words[0].l > left + 150) {
        cantos.push({ title: "", paras: [], page: p });
        const n = roman(s.replace(CANTO_WORD, "").replace(/[T1!|]/g, "I").replace(/[OG0]/g, "C").replace(/[^IVXLCivxlc]/g, ""));
        if (n !== cantos.length) console.log(`  heading "${s}" (page ${p}) taken as canto ${cantos.length}`);
        state = "title";
        continue;
      }
      if (state === "invocation") {
        if (p === start) invocation.push(s);
        continue;
      }
      const cur = cantos[cantos.length - 1];
      let words = l.words;
      let numbered = false;
      if (words.length > 1 && words[0].l < left - 30 && isNumber(words[0].t)) {
        words = words.slice(1);
        numbered = true;
      } else if (/^\d{1,3}$/.test(words[0].t) && words.length > 1 && !(/^[01]$/.test(words[0].t) && words[0].l >= left - 10)) {
        // ("0" and "1" in the text column are the vocative O and the pronoun I, as the second scans read them.)
        words = words.slice(1);
        numbered = true;
      }
      const t = words.map((w) => w.t).join(" ");
      const indent = words[0].l - left;
      const centred = indent > 120 && words[words.length - 1].r < right - 120;
      if (state === "title") {
        if (centred && !numbered && !isSpoke(t)) {
          cur.title += (cur.title ? " " : "") + t;
          continue;
        }
        state = "summary";
      }
      const spoke = isSpoke(t) && (centred || indent > 200);
      if (state === "summary") {
        if (!spoke && !(numbered && /^[1Il]$/.test(l.words[0].t))) continue; // verse 1
        state = "text";
      }
      if (spoke) {
        cur.paras.push({ lines: [], spoke: t });
        prevShort = false;
        continue;
      }
      const last = cur.paras[cur.paras.length - 1];
      const ended = !!last?.lines.length && /[.!?]["'”’]*\s?[*†‡§¶tfJ|]{0,2}["'”’]*$/.test(last.lines[last.lines.length - 1]);
      if (!last || (ended && (prevShort || (indent > 30 && indent < 120)))) cur.paras.push({ lines: [t] });
      else last.lines.push(t);
      prevShort = l.words[l.words.length - 1].r < right - 80;
    }
  }
  console.log(`markandeya: ${cantos.length} canto headings`);

  // How often each word occurs in the book: for footnote marks glued to a word and for b/h misreadings.
  const count = new Map<string, number>();
  for (const c of cantos)
    for (const x of c.paras) for (const l of x.lines) for (const w of l.match(/[A-Za-z]+/g) ?? []) count.set(w, (count.get(w) ?? 0) + 1);
  const { vocab, seen, known, cross, word, join, tally } = await repairs("markandeya", count, (w) => keepAccent(w));

  // The OCR reads Pargiter's accented S (s'iva, a s'raddha) as "^", but also his dotted n and d (Pandu read "Pa^u",
  // "Marka^deya") and a speck before a word ("^these"). Each "^" is settled by which reading of the whole word this
  // book and the other scans have elsewhere (MP_COUNTS): s' when none is attested.
  const loose = (w: string) => w.replace(/'/g, "");
  const ci = new Map<string, number>(), cs = new Map<string, number>();
  const tallyWord = (w: string) => {
    const x = loose(w);
    cs.set(x, (cs.get(x) ?? 0) + 1);
    ci.set(x.toLowerCase(), (ci.get(x.toLowerCase()) ?? 0) + 1);
  };
  for (const c of cantos) for (const x of c.paras) for (const l of x.lines) for (const w of l.match(/[A-Za-z'^]+/g) ?? []) if (!w.includes("^")) tallyWord(w);
  for (const id of [...SECOND.markandeya, ...MP_COUNTS])
    for (const w of (await scan("markandeya", "txt", id)).replace(/[-¬]\s*\n\s*/g, "").match(/[A-Za-z'^4]+/g) ?? [])
      tallyWord(w.replace(/(?<=[A-Za-z])[\^4](?=[a-z])|^\^(?=[a-z])/g, "s"));
  // A word with s' or c' that this book or the other scans attest is not "repaired" from them (they drop the mark).
  const keepAccent = (w: string) => /[sc]'[a-z]/.test(w) && (ci.get(loose(w).toLowerCase()) ?? 0) >= 2;
  const caretPart = (p: string, first: boolean, opening = false) => {
    let cands = [""];
    for (const [k, ch] of [...p].entries()) {
      const opts = ch === "\uE000" ? (k === 0 ? (first ? ["S'", ""] : ["s'", ""]) : ["s'", "n", "d"]) : [ch];
      cands = cands.flatMap((c) => opts.map((o) => c + o)).slice(0, 64);
    }
    let best = cands[0], score = -1;
    for (const c of cands) {
      const n = ci.get(loose(c).toLowerCase()) ?? 0;
      if (n > score) [best, score] = [c, n];
    }
    // Inside a plain English word the "^" is some other letter misread ("whe^e", "pro^nise"): a common word wins.
    if (score < 3 && /^[a-z]*\uE000[a-z]*$/i.test(p) && (p.match(/\uE000/g) ?? []).length === 1)
      for (const x of ["", ..."abcdefghijklmnopqrstuvwxyz", "rn", "rv", "ri", "li"]) {
        const c = p.replace("\uE000", x);
        const n = ci.get(c.toLowerCase()) ?? 0;
        if (known(c) && n > 3 * Math.max(score, 1) && c.length > 2) [best, score] = [c, n];
      }
    // Case at the word's start: as the word is mostly printed (Siva, but sraddha).
    if (first && !opening && best.startsWith("S'")) {
      const rest = loose(best).slice(1);
      if ((cs.get(`s${rest}`) ?? 0) > (cs.get(`S${rest}`) ?? 0)) best = `s${best.slice(1)}`;
    }
    return best;
  };
  // After a hyphen, a "^" before an English word is the OCR's dash ("art,-^he" is "art,—he").
  const caret = (w: string, opening: boolean) => {
    const a = w.split(/(-)/);
    for (let i = 0; i < a.length; i++) {
      if (!a[i].includes("\uE000")) continue;
      const lead = a[i].startsWith("\uE000");
      a[i] = caretPart(a[i], i === 0, opening);
      if (i > 0 && lead && !/^s'/.test(a[i])) a[i - 1] = "—";
    }
    return a.join("");
  };

  const clean = (s: string) => {
    let t = s
      .replace(/''/g, '"')
      .replace(/(^|[\s"'(—-])\^(?=[a-z])/g, "$1\uE000")
      .replace(/(?<=[a-z])\^(?=[a-z])/g, "\uE000")
      .replace(/[A-Za-z'\uE000-]*\uE000[A-Za-z'\uE000-]*/g, (w, at: number, all: string) => caret(w, /(^|[.!?]["']?\s+["'(]?)$/.test(all.slice(0, at))))
      .replace(/[*†‡§¶�^|■•]+/g, "")
      // Marks after punctuation: "buffaloes,f", "necks t and".
      .replace(/([,.;:!?"'])\s?(?:[fJ+£$%X]|II|1\[|T\[)(?=\s|$)/g, "$1")
      .replace(/([,.;:!?"'])(?:tt|t|lf|lt|lT)(?=\s|$)/g, "$1")
      .replace(/(^|\s)(?:[fJt+£%]|II|1\[|T\[)(?=\s|$)/g, "$1")
      .replace(/(^|[\s"'(—-])0(?=$|[\s,!"'])/g, "$1O")
      .replace(/(^|[\s"'])l(?=\s)/g, "$1I");
    // The book's prose has no digits: what is left are margin verse numbers, page and sheet numbers.
    t = t
      .replace(/[«»€{}<>\\]/g, "")
      .replace(/(^|\s)1(?=\s[a-z])/g, "$1I")
      .replace(/(^|[\s"'])\d{1,3}[.,]?(?=$|[\s"'])/g, "$1");
    for (const [re, to] of FIX) t = t.replace(re, to);
    t = t.replace(/\bTama's\b/g, "Yama's").replace(/\bYas'ishtha\b/g, "Vas'ishtha").replace(/\bYisvamitra\b/g, "Visvamitra");
    t = t.replace(/(?<![A-Za-z'-])[A-Za-z]+(?![A-Za-z'-])/g, (w) => (Object.hasOwn(SLIPS, w) ? SLIPS[w] : w));
    t = cross(t.replace(/\s+/g, " ")).replace(/[A-Za-z]+/g, word);
    // The OCR spaces quotation marks off from their words.
    t = t
      .replace(/(^|[,:;—]\s?|[.!?]\s(?=" [A-Z]))" /g, '$1"')
      .replace(/ "(?=\s|$)/g, '"')
      .replace(/ ([,.;:!?])/g, "$1")
      .replace(/ ?— ?/g, "—")
      .replace(/([a-z])- (?=[a-zA-Z])/g, "$1-")
      // An opening quote read against the word before it ("exclaiming\" Save me"), and doubled quotes.
      .replace(/([a-z])" (?=[A-Z])/g, '$1 "')
      .replace(/([.!?,])"" ?(?=[A-Z])/g, '$1" "')
      .replace(/(^|[\s—])""(?=[A-Za-z])/g, '$1"')
      // A hyphen read at the start of a line's first word ("half -moon", "woman -who"): a compound where the book prints
      // the compound so, else a speck.
      .replace(/([A-Za-z']+) -([a-z]+)/g, (m, x: string, y: string) => ((midline.get(mkey(`${x}-${y}`)) ?? 0) > 0 || /^(self|half|twice|ill|well)$/i.test(x) ? `${x}-${y}` : `${x} ${y}`));
    // A dash before a word is read with a stray S' ("Benares—S'the choice"); stray doubled marks and specks; two words
    // run together over a speck read as a full stop or comma ("was.covered", "comm.ensurate").
    t = t
      .replace(/([—-])\s?S'(?=(?:the|this|these|that|they|then|there|he|her|whose|if|in|is|to|for|so|and|such)\b)/g, "—")
      .replace(/(?<![A-Za-z])(?:JJ|TT|ft|tt|ff)(?![A-Za-z'])/g, "")
      .replace(/[@£$~_]/g, "")
      .replace(/,;/g, ",")
      .replace(/;-/g, ";—")
      .replace(/([a-z]+)([.,:])([a-z]+)/g, (m, x: string, mark: string, y: string) =>
        x.length > 1 && y.length > 1 && (known(x) || seen(x) > 9) && (known(y) || seen(y) > 9) ? `${x}${mark === "." ? "" : mark} ${y}` : known(x + y) || seen(x + y) > 9 ? x + y : m,
      )
      .replace(/ {2,}/g, " ");
    return t.trim();
  };

  // A hyphen at a line's end: kept or dropped as the same word is printed within a line elsewhere in the book (its
  // notes and index included): "Pahlavas" is Pahlavas, "Go-mati" keeps its hyphen. Otherwise as join() decides.
  const midline = new Map<string, number>();
  const mkey = (w: string) => w.toLowerCase().replace(/[\^']/g, "");
  for (const pg of all) for (const l of pg) for (const w of l.words.slice(0, -1)) for (const x of w.t.match(/[A-Za-z'^-]+/g) ?? []) {
    const k = mkey(x.replace(/^-+|-+$/g, ""));
    midline.set(k, (midline.get(k) ?? 0) + 1);
  }
  const mpJoin = (ls: string[]) => {
    let out = "";
    for (const l of ls) {
      const m = /([A-Za-z'^]+(?:-[A-Za-z'^]+)*)-$/.exec(out);
      const n = /^([A-Za-z'^]+)/.exec(l);
      if (m && n) {
        const hy = midline.get(mkey(`${m[1]}-${n[1]}`)) ?? 0, jn = midline.get(mkey(m[1] + n[1])) ?? 0;
        const last = /[A-Za-z'^]+$/.exec(m[1])![0];
        const hy2 = midline.get(mkey(`${last}-${n[1]}`)) ?? 0, jn2 = midline.get(mkey(last + n[1])) ?? 0;
        if (hy + hy2 !== jn + jn2 && /^[a-z]/.test(n[1])) {
          out = hy + hy2 > jn + jn2 ? out + l : out.slice(0, -1) + l;
          continue;
        }
      }
      out = join([out, l].filter(Boolean));
    }
    return out;
  };

  const book: Verse[][] = [];
  for (let i = 0; i < cantos.length; i++) {
    const c = cantos[i];
    const verses: Verse[] = [];
    let spoke = "";
    if (cantos.length !== TITLES.length) throw new Error(`${cantos.length} cantos, ${TITLES.length} titles`);
    if (i === 0) verses.push({ v: "1", t: clean(mpJoin(invocation)) });
    for (const x of c.paras) {
      if (x.spoke) spoke += (spoke ? "\n" : "") + clean(x.spoke).replace(/\s+([:.])/g, "$1");
      const t = clean(mpJoin(x.lines));
      if (!t) continue;
      verses.push({ v: String(verses.length + 1), t: spoke ? `${spoke}\n${t}` : t });
      spoke = "";
    }
    if (spoke && verses.length) verses[verses.length - 1].t += `\n${spoke}`;
    hand(i + 1, verses);
    if (i === 0) verses.splice(1, 0, { v: "", t: MP_OPENING }), verses.forEach((v, k) => (v.v = String(k + 1)));
    if (!verses.length) console.log(`  canto ${i + 1} (page ${c.page}): no text`);
    book.push(verses);
  }

  // One spelling per word for Pargiter's accented s and c (s'iva, c'andra), as the site's Vishnu Purana writes s': a
  // word the book prints with the mark somewhere has it everywhere (the OCR often drops the mark, seldom invents it).
  const words = (t: string) => t.match(/[A-Za-z][A-Za-z']*[A-Za-z]/g) ?? [];
  const base = (w: string) => w.replace(/'s$/, "");
  const freq: Record<string, number> = JSON.parse(await readFile(path.join(ROOT, "data", "words", "freq-en.json"), "utf8"));
  const key = (w: string) => w.replace(/(?<=[sc])'(?=[a-z])/gi, "").toLowerCase();
  let spelling = new Map<string, string>(), plain = new Map<string, number>();
  const spell = () => {
    const marked = new Map<string, Map<string, number>>();
    plain = new Map<string, number>();
    for (const vs of book) for (const v of vs) for (const w0 of words(v.t)) for (const w of base(w0).split("-")) {
      const k = key(w);
      if (/[sc]'[a-z]/i.test(w)) {
        const f = w[0].toLowerCase() + w.slice(1);
        const m = marked.get(k) ?? new Map<string, number>();
        m.set(f, (m.get(f) ?? 0) + 1);
        marked.set(k, m);
      } else plain.set(k, (plain.get(k) ?? 0) + 1);
    }
    spelling = new Map<string, string>();
    for (const [k, m] of marked) {
      const [f, n] = [...m].sort((a, b) => b[1] - a[1])[0];
      // An English word is never given the mark ("song" for an OCR's "^ong"), nor is a word whose marked form is far
      // rarer than a misreading would explain.
      if ((freq[k] ?? 0) >= 3 || MP_PLAIN.has(k) || (plain.get(k) ?? 0) > 10 * n) continue;
      spelling.set(k, f);
    }
  };
  // After a hyphen the mark is on a small letter ("S'ata-s'ringin", "Kama-s'astra").
  const accent = (t: string) =>
    t.replace(/[A-Za-z][A-Za-z']*[A-Za-z]/g, (w) => {
      const tail = /'s$/.test(w) && !/[sc]'s$/i.test(w.slice(-3)) ? "'s" : "";
      const b = tail ? w.slice(0, -2) : w;
      const f = spelling.get(key(b));
      if (!f) return w;
      return (/^[A-Z]/.test(b) ? f[0].toUpperCase() + f.slice(1) : f) + tail;
    }).replace(/(?<=[A-Za-z]-)([SC])'(?=[a-z])/g, (m, x: string) => `${x.toLowerCase()}'`);
  if (process.env.MP_SPELLINGS) for (const [k, f] of spelling) if (plain.get(k)) console.log(`  spelling ${k} -> ${f} (${plain.get(k)} plain)`);

  spell();
  await resetVersion("markandeya-purana", "pargiter-mp");
  let total = 0;
  for (let i = 0; i < book.length; i++) {
    const verses = book[i];
    for (const v of verses) v.t = accent(v.t);
    if (!process.env.MP_NO_VOTE) hand(i + 1, verses, MP_VOTE); // (MP_NO_VOTE=1: the text the vote rows were made against)
  }
  // Specks the OCR reads as stops, commas and dashes, quotes spaced off their words, and a hyphen inside a plain word
  // ("adora-tion") that the book never prints so.
  const tidy = (t: string) =>
    t
      .replace(/\b([A-Za-z]{2,})\. (?=[a-z])/g, (m, w: string) => (/^(etc|viz|lit|ed|vol|ch|cf)$/i.test(w) ? m : `${w} `))
      .replace(/([,.!?;])"(?=[A-Za-z])/g, '$1" ')
      .replace(/([,.;])[-(] /g, "$1 ")
      .replace(/ ([!?;:])/g, "$1")
      .replace(/(^|[—:]|\n)' (?=[A-Za-z])/g, "$1'")
      .replace(/,,|;;/g, (m) => m[0])
      .replace(/(?<!\.)\.\.(?!\.)/g, ".")
      .replace(/(?<![A-Za-z'-])[A-Z][A-Za-z']*(?:-[A-Za-z']+)*/g, (w) => MP_NAMES[w] ?? w)
      .replace(/([,;:])[,;:]+/g, "$1")
      .replace(/(?<![A-Za-z'-])(a|an|the|shall)[:;,.] (?=[a-z])/g, "$1 ")
      .replace(/([.!?]["'])[!.](?=\s|$)/g, "$1")
      // a speck read as an apostrophe ("kingdom' gone"), unless a quotation opened before it ("called 'dharana' or")
      .replace(/(^|\s)([A-Za-z][A-Za-z-]*[abd-rt-z])' (?=[a-z])/g, (m, pre: string, w: string, at: number, all: string) =>
        /(^|\s)'[A-Za-z][^']{0,40}$/.test(all.slice(Math.max(0, at - 45), at + pre.length)) ? m : `${pre}${w} `)
      .replace(/(^|\s)-(?=[A-Z][a-z])/g, "$1")
      .replace(/,(?=\n|$)/g, ".")
      .replace(/(^|\n)- (?=[A-Z])/g, "$1")
      .replace(/\. (Sir|sir),/g, ", $1,")
      .replace(/(?<=\b(?:the|is|as|called|named|a|an|of|be)) ?" (?=[a-z])/g, ' "')
      .replace(/-bom\b/g, "-born")
      .replace(/\b(in|of|to|by)-(a|the)\b/g, "$1 $2")
      .replace(/\bIhave\b/g, "I have")
      .replace(/\bJcnow/g, "know")
      .replace(/\bthon\b/g, "thou")
      .replace(/\b(will|shall|must|may|might|should|would|can|could|not|to|whether \w+) he (?=(?:a|an|the|thy|my|his|her|so|made|slain|done|given|killed|seen|born|[a-z]+ed)\b)/g, "$1 be ")
      .replace(/\bhing\b/g, "king")
      .replace(/\bMng\b/g, "king")
      .replace(/\bx\)i\b/g, "of")
      .replace(/(^|\n)([A-Z][a-z'-]+), spoke(?=[:.])/g, "$1$2 spoke")
      .replace(/\.!/g, "!")
      .replace(/([a-z])-(?=[;,.])/g, "$1")
      .replace(/(?<=[a-z,;] )S'raddha/g, "s'raddha")
      // an opening single quote with no closing one after it ("obeyed 'thy command")
      .replace(/(?<=\s)'(?=[a-z])/g, (m, at: number, all: string) => (/[A-Za-z.,;!?]'(?![A-Za-z])/.test(all.slice(at + 1)) ? m : ""))
      .replace(/([.!?]) '$/g, "$1")
      .replace(/\b([a-z]+)-([a-z]+)\b/g, (m, x: string, y: string) =>
        known(x + y) && !(known(x) && known(y)) && (midline.get(mkey(x + y)) ?? 0) + (count.get(x + y) ?? 0) > 2 * (midline.get(mkey(m)) ?? 0) ? x + y : m);
  // A double quote set against the next word while a quotation is already open closes it: the OCR spaced it off the
  // word before ('a s'udra indeed! "Whatever' is 'indeed!" Whatever').
  const dquotes = (t: string) => {
    let open = false;
    return t.replace(/(?<=^|[\s—(])"(?=\S)|"(?=\s|$|[,.;:!?—'])|(?<=\S)"(?=\S)/g, (m, at: number) => {
      const before = t[at - 1] ?? " ", after = t[at + 1] ?? " ";
      if (/\s|—|\(/.test(before) && !/\s/.test(after)) {
        if (open && before === " " && /[.!?]/.test(t[at - 2] ?? "")) return (open = false), "\u0001";
        return (open = true), m;
      }
      open = false;
      return m;
    }).replace(/ \u0001/g, '" ');
  };
  // A single quote the OCR spaced off its word: opening or closing as the quotes before it in the verse go (a quote
  // set against a word's start opens, one after a stop closes; "gods' " and "Ric' " are not quotes).
  const quotes = (t: string) => {
    let open = false;
    return t.replace(
      /(?<=^|[\s—"(])'(?=[A-Za-z])|(?<=[A-Za-z.,;:!?])'(?=[\s.,;:!?—"]|$)| '(?= )| '(?=[.,;:!?]|$)/g,
      (m, at: number) => {
        if (m === "'" && /[A-Za-z]/.test(t[at + 1] ?? "")) return (open = true), m; // opening, set against its word
        if (m === "'") {
          if (open || /[.,;:!?]/.test(t[at - 1])) open = false; // closing (else an apostrophe)
          return m;
        }
        if (t[at + 2] === " ") {
          // spaced off on both sides
          open = !open;
          return open ? " '\u0000" : "'";
        }
        open = false;
        return "'"; // before a stop: closing
      },
    ).replace(/\u0000\s?/g, "");
  };
  // The spellings again, with the vote's corrections counted, and the cantos written.
  spell();
  for (let i = 0; i < book.length; i++) {
    const verses = book[i];
    for (const v of verses) v.t = process.env.MP_NO_VOTE || process.env.MP_NO_TIDY ? accent(v.t) : tidy(dquotes(quotes(accent(v.t))));
    if (!process.env.MP_NO_VOTE && !process.env.MP_NO_TIDY) hand(i + 1, verses, MP_READ);
    await writeChapter("markandeya-purana", "pargiter-mp", "mp", i + 1, verses, undefined, TITLES[i] ? accent(TITLES[i]) : undefined);
    total += verses.length;
  }
  console.log(`markandeya-purana/pargiter-mp: ${cantos.length} cantos, ${total} verses, ${tally.crossed} words taken from a second scan, ${spelling.size} accented spellings`);
}

/** The line on page 2 that the main scan's OCR dropped (read from the other scans and the page image). */
const MP_OPENING = "Having adored Narayana, and Nara the best of men, the goddess Sarasvati, and then Vyasa, let him utter the verse of Victory!";
/** Names the OCR misread now and then, as the book spells them everywhere else (whole words, applied last). */
const MP_NAMES: Record<string, string> = {
  "C'aksliusha": "C'akshusha", "O'anda": "C'anda", "C'antjika": "C'andika", "C'baya": "C'haya", "Dynti-mat": "Dyuti-mat",
  Haimini: "Jaimini", Karandhamg: "Karandhama", KJraushtuki: "Kraushtuki", Kraustuki: "Kraushtuki", Kraushtnki: "Kraushtuki",
  Kraushtuti: "Kraushtuki", "Ku-jrimbha": "Kujrimbha", "Kuvalayds'va": "Kuvalayas'va", Kuvalayalva: "Kuvalayas'va",
  "M'adalasa": "Madalasa", Maddlasa: "Madalasa", Madilasa: "Madalasa", Mdrkandeya: "Markandeya", "Mai'kandeya": "Markandeya",
  Marbandeya: "Markandeya", Markaijdeyg: "Markandeya", Mudavati: "Muda-vati", "Mudd-vati": "Muda-vati", Nahhaga: "Nabhaga",
  "Ni-s'umbha": "Nis'umbha", "Buc'i": "Ruc'i", Sanjfia: "Sanjna", Sanjua: "Sanjna", Svayamhhuva: "Svayambhuva",
  Trashtfi: "Tvashtri", Tvashtji: "Tvashtri", Variithini: "Varuthini", Vartithini: "Varuthini", Vardthini: "Varuthini",
  Variitliiiii: "Varuthini", "Viiva-devas": "Vis'va-devas", "Vis'vdmitra": "Vis'vamitra", Vilvamitra: "Vis'vamitra",
  "Vis'va-mitra": "Vis'vamitra", Svadhd: "Svadha", Svarodisha: "Svaroc'isha",
  Parana: "Purana", Puraaa: "Purana", Tte: "The", Mann: "Manu", "Mann's": "Manu's", Ndga: "Naga", Ndgas: "Nagas", Eetu: "Ketu", "Eetu-virya": "Ketu-virya", "Suvfra's": "Suvira's",
};
/** Words printed without the mark although a misreading gives them one. */
const MP_PLAIN = new Set<string>([]);

// BEGIN MP_VOTE
// Word-by-word corrections from aligning the output against four independent OCRs of the same printing (archive.org
// dli.bengal.10689.924, in.ernet.dli.2015.196011, in.ernet.dli.2015.188841, dli.ernet.233392, the-markandeya-purana):
// where the other readings outvote this scan's, checked by sense, by Pargiter's other spellings, or on the page image.
// Same format as HAND, applied to the final text (after the accent spelling).
const MP_VOTE = String.raw`
1:9|Xandana,|Nandana,
1:15|auger,|anger,
2:2|egg-bom?|egg-born?
2:2|Vidyud-rdpa,|Vidyud-rupa,
2:4|Raksliasa|Rakshasa
2:8|angel-swiftly|anger swiftly
2:11|S'ajnika|S'amika
2:11|Tudbishthira|Yudhishthira
2:12|led ofi|led off
2:12|gone? Te|gone? Ye
2:12|gods. ' Te|gods. ' Ye
2:13|the ase|the use
2:14|Budra,|Rudra,
3:2|TLou,|Thou,
3:6|Brahmarsni,|Brahmarshi,
3:6|ptire-minded|pure-minded
3:6|Yiudhya|Vindhya
3:7|foi-thy|for thy
3:9|joined. ' Te|joined. ' Ye
3:12|up bis|up his
3:12|injure bis|injure his
3:12|in out|in our
3:17|Skew|Shew
3:17|begp-iled|beguiled
3:20|Sfamlka|S'amika
3:21|eons|sons
4:2|theif|their
4:2|mountain, ha|mountain, he
4:3|Tnen,|men,
4:6|fall|full
4:8|Mahi-bharata|Maha-bharata
4:8|high-aouled|high-souled
4:9|meaning|beginning
4:9|Vishpu,|Vishnu,
4:10|Sfesha,|S'esha,
4:10|farm|form
4:10|devotee;|devotees;
4:11|Mathnra.|Mathura.
5:1|Dbarnia;|Dharma;
5:1|Tvashs'ri|Tvashtri
5:3|Ajid|And
5:5|Danayas|Danavas
5:5|Rarth,|earth,
5:6|Tudhishthira;|Yudhishthira;
5:6|Rarth.|Earth.
6:2|sheldrakes|shieldrakes
6:2|screw-pinest|screw-pines
6:2|ka-data|kadamba
6:2|S'lira,|S'ura,
6:2|Dnryodhana,|Duryodhana,
6:3|Grotama,|Gotama,
6:4|Sdta,|Suta,
7:8|spoke.
Tte|spoke.
The
7:9|Raja-sliya|Raja-suya
7:9|Viivamitra|Vis'vamitra
7:11|"Oive|"Give
7:15|Iwaist-band|waist-band
7:20|Yis'vamitra|Vis'vamitra
7:22|tliy|thy
7:24|hiss'wife|his wife
7:24|"Pie|"Fie
8:1|spoke.
Te|spoke.
Ye
8:3|sacrifice he|sacrifice be
8:3|Raja-sliya|Raja-suya
8:3|"Grone|"Gone
8:7|batted|bathed
8:8|as'tation;|agitation;
8:12|gs've|give
8:12|"Eise|"Rise
8:14|of yon|of you
8:14|yield np|yield up
8:16|Hcked|kicked
8:18|hoy:|boy:
8:24|hole|look
8:32|Viivamitra|Vis'vamitra
8:36|sonl-engrossing|soul-engrossing
8:36|sank|sunk
8:36|no(m|noon
8:37|tih.e|the
8:37|e'andala,|c'andala,
8:37|birming-grotmd,|burning-ground,
8:38|great heap|great heaps
8:38|tile|the
8:38|Takshas,|Yakshas,
8:38|Dakdnis,|Dakinis,
8:40|son. Gro|son. Go
8:40|Taona's|Yama's
8:40|Karaka|Naraka
8:49|Pate,|fate,
8:51|falteringly:—"Me|falteringly:—"Fie
8:51|Tliereupon|Thereupon
8:51|Ceasiag|Ceasing
8:54|sleilder-linibed|slender-limbed
8:55|Thon|Thou
8:55|Maha-ranrava|Maha-raurava
8:55|Thich|which
8:55|Ifaraka,|Naraka,
8:62|Fortujie.|fortune.
8:63|Idng,|king,
8:63|Indxa|Indra
8:71|Uanas,|Usanas,
8:73|Raja-siiya|Raja-suya
9:1|Vaiishtha,|Vas'ishtha,
9:6|Brahmd,|Brahma,
9:6|averted ia|averted in
9:7|Kau&kas|Kaus'ikas
9:7|Rajasdya|Raja-suya
10:1|Declare ray|Declare my
10:3|Sujpreme|Supreme
10:3|gum,|guru,
10:4|Suprenas'e|Supreme
10:4|gums,|guru's,
10:4|Rio'|Ric'
10:4|wromen's|women's
10:18|Nirayajf|Niraya,
10:20|high-sonled|high-souled
11:1|placing it|placing its
11:6|here, lie|here, he
11:6|re-bom|re-born
13:1|born ia|born in
14:1|Tlius|Thus
14:4|Becked|Decked
14:22|they Ue|they lie
14:27|engrossed ia|engrossed in
14:32|Wood|blood
14:44|brdhman-slayer,|brahman-slayer,
15:1|I" Tor|I" for
15:16|Ranrava|Raurava
15:26|"Oome,|"Come,
15:27|"Tor|"For
15:28|Dhanna|Dharma
15:29|Dhanna|Dharma
16:5|Dattdtreya?|Dattatreya?
16:8|lier|her
16:19|high-bom|high-born
16:22|Anasdya.|Anasuya.
16:24|Anasdya|Anasuya
17:1|Tlien|Then
17:2|Sfiva|S'iva
17:2|Brfthma,|Brahma,
17:2|JPurvasas,|Durvasas,
17:2|Ipijg|long
17:2|Vibw|Vishnu
17:2|Patts'treya|Dattatreya
17:2|Pattatreya,|Dattatreya,
17:2|Vighnu|Vishnu
17:2|foi?ia|form
17:2|Byfthraia,|Brahma,
17:3|Duyvagas,|Durvasas,
18:5|Davas.'|Danavas.'
18:5|Vipra-o'itti|Vipra-c'itti
18:5|Ddnavas.|Danavas.
18:12|tenches|touches
19:12|S'amga,|S'arnga,
19:12|Pnranas|Puranas
19:13|high-sonled|high-souled
20:1|Talorous|valorous
20:2|Ndga-world.|Naga-world.
20:6|high-bom|high-born
20:10|leasts|beasts
21:3|-Tith|with
21:4|Wliy|why
21:5|soit-skinned,|soft-skinned,
21:6|Taksha,|Yaksha,
21:7|Ajid|And
21:7|s'ddra|s'udra
21:7|Grandharvas|Gandharvas
21:8|Jiero;|hero;
21:9|truly. TSo|truly. No
21:9|as ill|as in
21:15|dwells. Bui|dwells. But
22:1|rest If|rest of
22:1|Baieh|each
22:1|Dinavas|Danavas
22:2|land|and
22:2|meek|neck
22:2|Dharmai|Dharma
22:2|Tamnna.|Yamuna.
22:2|fixed hie|fixed his
22:4|S'lidra|s'udra
22:4|meek-ornament;|neck-ornament;
22:4|brdhmans'|brahmans'
22:4|"Tala-ietii|"Tala-ketu
22:6|high-bom|high-born
22:6|reflection. ' Te|reflection. ' Ye
22:10|Tamund's|Yamuna's
23:6|wowjow-s'thishave|woman—this have
23:6|Grandharva,|Gandharva,
23:7|t)thers?|others?
23:7|Woinan,|woman,
23:7|deaf|dear
23:9|Aivatara|Asvatara
23:10|austerities. Ami|austerities. And
23:10|Plafcshavatarana,|Plakshavatarana,
23:11|Thon,|Thou,
23:12|Avatara.|As'vatara.
23:12|Ndga|Naga
23:15|hala|Bala
23:15|a'Hd|and
23:15|also tie|also the
23:16|Jadas'spoke.|Jada spoke.
23:17|Toga;|yoga;
23:19|lovely-toothed|lovely-teethed
23:20|should he|should be
23:23|Siatru-jit's|S'atru-jit's
23:23|Tiim.|him.
23:25|those ia|those in
23:25|Tirtuous|virtuous
23:25|Uve,|live,
24:1|to he|to be
24:1|banqueted.|banquetted.
24:2|Kuvalayds'va|Kuvalayas'va
24:5|thon|thou
24:5|thy-favoxu"i|thy favour,
24:6|Avatara|Asvatara
24:7|Ifaga|Naga
24:8|father, io|father, to
24:8|STie|She
24:9|Sfambara?"|S'ambara?"
24:9|Avatara|Asvatara
24:10|Madalasd|Madalasa
24:11|Avatara|As'vatara
24:14|Avatara|Asvatara
24:15|wile.|wife.
24:16|objects|object
24:16|has'ened.|happened.
25:4|Tvere|were
26:1|trained ap|trained up
26:5|Vi-krdnta,|Vi-kranta,
26:6|tallest|tellest
26:6|Maha-rdjd,|Maha-raja,
26:9|regarded a&|regarded as
26:12|hrahmans|brahmans
27:2|the had|the bad
28:4|fo'Vkr|four
28:5|thread, Tie|thread, he
28:6|gtiha-stha's|griha-stha's
28:8|"Bat|"But
29:3|Tajur-Veda;|Yajur-Veda;
29:6|heing|being
29:6|hali|bali
29:6|Bralima|Brahma
29:7|family-hali,|family-bali,
29:8|Baok|back
29:8|he'timis|he turns
29:8|should he|should be
29:8|hears|bears
29:8|to he|to be
29:9|should he|should be
29:9|give ail|give an
29:9|brahmans; o|brahmans; or
29:9|perform;he|perform the
29:12|Tbeen|been
30:3|Iraddha|s'raddha
30:5|words ' Te|words ' ye
30:5|arghya-oblation ia|arghya-oblation in
30:6|woman Iby|woman by
30:7|may he|may be
31:1|thete-above|there-above
31:5|Hiouth|mouth
31:6|addha.|s'raddha.
31:13|should he|should be
31:13|Grods.|gods.
31:14|Vilve|Vis've
31:14|Svadha he|Svadha be
31:14|sesamnm-seed|sesamum-seed
32:2|iraddha|s'raddha
32:2|the rum|the ruru
32:4|Ajid|And
32:5|Bakshasas.|Rakshasas.
32:5|cook,|cock,
32:6|safety Ibe|safety be
32:10|Whatever, ia|Whatever, in
32:11|Ifow|Now
32:12|bufialo-beef,|buffalo-beef,
33:2|Avini|As'vini
33:2|Reyati|Revati
33:2|Yis'akha|Vis'akha
34:2|"Thouliast|"Thou hast
34:18|should he|should be
34:18|"Pood|"Food
34:23|clad ia|clad in
34:41|hath-ing|bathing
34:45|Vpith|with
34:46|the ceremonies to|the ceremony to
34:59|taking np|taking up
34:59|Mariaka,|Manaka,
34:59|Gruhyas,|Guhyas,
34:59|oblations ia|oblations in
34:59|Oliver|offer
34:59|and ia|and in
34:60|north|mouth
34:60|root cf|root of
34:60|ndndi-mukha|Nandi-mukha
34:60|month|mouth
34:67|well-vnsher,|well-wisher,
35:1|should he|should be
35:2|re-turning.|re-burning.
35:2|Rarthen|Earthen
35:9|nngs'ients|unguents
35:12|Granges,|Ganges,
35:13|Jias|has
35:13|cook,|cock,
36:1|/rom|from
37:3|Then lie|Then he
37:5|well-a&cted|well-affected
37:5|Icings|kings
37:9|Self-consoioiisness,|Self-consciousness,
37:9|disposition ji|disposition in
38:4|and com|and corn
39:2|liard|hard
39:4|religions|religious
39:9|BJfe|are
39:9|Prandyama|Pranayama
39:10|eye-brows, aud|eye-brows, and
40:2|s'riddhas|s'raddhas
40:6|markss'|marks'
40:7|Inmp|lump
40:7|Bhiir|Bhur
41:3|Bliould|should
41:8|letter|better
41:8|ai-e|are
42:2|hod/y.|body.
42:6|that be|that he
43:1|Mabaraja;|Maharaja;
43:14|Wien|When
44:1|o&;er.|object.
44:3|thee np,|thee up,
44:8|large-minded Mng|large-minded king
44:10|large-minded, ia|large-minded, in
45:4|mind-bom|mind-born
45:5|Hiranya-garhha,|Hiranya-garbha,
45:7|Mabat|Mahat
45:8|pro-party|property
45:8|Ahankdra|Ahankara
45:11|Rarth;|earth;
45:15|Abankara|Ahankara
46:2|permanent|permeant
46:7|month; oi|month; of
47:3|liim|him
47:11|tirdhya-srotas";|urdhva-srotas";
48:5|Grods|gods
48:8|yaks'ana,.|yakshana,
48:8|Takshas,|Yakshas,
48:12|Prom|From
48:13|ami-shtuhh|anu-shtubh
48:13|aptor-ydman|aptor-yaman
48:15|Takshas,|Yakshas,
49:4|Piiac'as,|Pisac'as,
49:8|can he|can be
49:8|drona-mukha.|droni-mukha.
49:8|Jaid|laid
49:8|hinds|kinds
49:14|hounds|bounds
49:15|Rishiss'|rishis'
50:3|Bhrigii,|Bhrigu,
50:3|"Wlhen|"When
50:7|Tamas|Yamas
50:7|of Tajna|of Yajna
50:7|and Tajna|and Yajna
50:7|Tajna|Yajna
50:7|gave Prasliti|gave Prasuti
50:8|Prasiiti;|Prasuti;
50:8|Dakslia|Daksha
50:9|Tamas|Yas'as
50:11|(Grrief),|(Grief),
50:11|(Unrigliteousness);|(Unrighteousness);
50:15|cast o&|cast off
50:15|Brahmd|Brahma
50:17|damageds'|damaged'
50:20|inhere|where
50:23|perform|performs
50:23|fov/red|poured
51:1|Yija-hara;|Vija-hara;
51:1|Ritu-barika,|Ritu-harika,
51:1|Grarbha-han|Garbha-han
51:4|be!";|so!";
51:5|Sakshasas.|Rakshasas.
51:6|S'akunis'|S'akuni
51:9|ball|bali
51:9|o'andala|c'andala
51:12|ball,|bali,
51:13|Svayarn-harikat;|Svayam-harika;
51:14|Bhrdmani.|Bhramani.
51:15|Dnhsaha.|Duhsaha.
51:17|Tohs|robs
51:20|Tatu-dhanas|Yatu-dhanas
51:20|ball|bali
51:20|darbha|durba
51:21|Analalf;|Anala;
51:22|Viriipa|Virupa
51:24|WTien|When
51:24|Kdka|Kaka
51:25|Gatida-pranta-rati|Ganda-pranta-rati
51:26|Grarbha-hantri|Garbha-hantri
51:27|Kshndraka|Kshudraka
51:28|TJnmatta|Unmatta
51:29|Tamah-prao'c'hadaka.|Tamah-prac'c'hadaka.
51:29|Grrahaka.|Grahaka.
51:29|(Grloomenveloper).|(Gloomenveloper).
51:29|Grrahaka|Grahaka
51:30|O'aurya|C'aurya
51:30|Svayain-hari|Svayam-hari
51:32|mnstard-seeed,|mustard-seed,
51:33|But Pra-o'anda|But Pra-c'anda
51:33|Litas|Likas
51:33|Pra-o'anda|Pra-c'anda
51:34|Prakaiaka.|Prakas'aka.
51:34|A-rdpa.|A-rupa.
52:2|Diis'as|Dis'as
52:5|I ana|I am
52:10|Pulastyaff|Pulastya
52:13|l/rdhva-bahu,|Urdhva-bahu,
52:13|TJrjd|Urja
53:3|Takshas|Yakshas
53:3|O'akshusha;|C'akshusha;
53:4|earths'with|earth with
53:5|Vapnsh-mat|Vapush-mat
53:5|Samrajf|Samraj
53:6|S'aka-ds'ipa,|S'aka-dvipa,
53:6|Yapush-mat|Vapush-mat
53:11|Prdkara,|Prakara,
53:11|TJd-bhida,|Ud-bhida,
53:12|Jimnta,|Jimuta,
53:13|Medfaa-tithi,|Medha-tithi,
53:14|TJie|The
53:15|Ktira;|Kuru;
53:15|Hii'anya:|Hiranya:
53:15|sort|son
53:16|Kim-pnrosha,|Kim-purusha,
53:17|religions|religious
54:1|Lok-loka|Lokaloka
54:3|j/q/araos|yojanas
54:4|Rast|East
54:5|Courts oi|Courts of
54:5|s'ddra,|s'udra,
54:5|eighty-fours'|eighty-four
54:5|Mern,|Meru,
54:6|Mshadha.|Nishadha.
54:6|ITishadha|Nishadha
54:7|elephaut's|elephant's
54:8|likes,|like a,
55:1|O'aitra-ratha,|C'aitra-ratha,
55:4|Madhn,|Madhu,
55:5|Maylira,|Mayura,
55:5|Svarna-iringin,|Svarna-s'ringin,
55:6|Takshas,|Yakshas,
56:2|mountains en|mountains on
56:2|O'aitra-ratha,|C'aitra-ratha,
56:2|stis'eaim,|stream,
56:3|Bhaglratha's|Bhagiratha's
56:3|south-em|southern
56:3|Grandha-madana|Gandha-madana
56:4|otter|other
56:5|aso,|also,
59:1|Pour,|Four,
59:1|And how|And Now
59:1|Kpta,|Krita,
59:3|arts|ai;e
59:6|Svakamhala,|Svakambala,
59:8|amj-ita,|amrita,
59:9|Ptinya,|Punya,
59:9|ocean ate|ocean are
59:10|Kini-purusha|Kim-purusha
59:10|Kurm,|Kuru,
60:3|Mern;|Meru;
60:3|Sfmev;|flower;
60:3|tl)p|the
61:1|hhdr-loka|Bhur-loka
61:3|Aranaspada|Arunaspada
61:7|danced, an|danced, and
61:7|Ifow|Now
61:8|thai|that
61:9|even on©|even one
61:9|rudest|most
61:9|blraliiflan|brahman
61:9|litoble|noble
61:9|tliat|that
61:9|Mlili,|Muli,
61:10|Vardthini,|Varuthini,
61:12|x)coasioiial|occasional
61:13|thei'e|there
61:15|Variithini|Varuthini
62:1|faultlefisly-s'haped|faultlessly-shaped
62:1|sighing,.nd|sighing. And
62:1|slenders'shaped|slender-shaped
62:1|adzed|seized
62:1|spoke:
Kow|spoke:
Now
62:2|Mirkandeya|Markandeya
62:3|all-uususpectingly|all-unsuspectingly
62:3|e?'.|her?'.
62:3|vie;|me;
62:3|fall|full
62:4|vei-y|very
62:6|falsehood—T|falsehood—I
63:1|Gandhai'va's|Gandharva's
63:4|Marn-dhanvan's|Maru-dhanvan's
63:5|fatlier-in-law,|father-in-law,
63:5|O'itrayudha,|C'itrayudha,
63:7|teri-ible|terrible
63:7|Rakshaaa|Rakshasa
63:7|become tme|become true
63:9|to mo|to me
64:1|Vibha-Tari.|Vibha-vari.
64:2|Padminr,|Padmini,
64:2|Grrieve|Grieve
64:2|Gaudharva,|Gandharva,
64:2|/oi/ier,|father,
64:2|Pai'a,|Para,
64:2|wise ia|wise in
64:3|Kala-vatj.|Kala-vati.
65:1|worthless ", aud|worthless ", and
65:3|wliile|while
65:3|hen-oakra-vaka|hen-c'akra-vaka
65:3|Toung|Young
65:5|but lam|but I am
66:1|years. Bat|years. But
66:2|Rastern|Eastern
66:3|s'ong|long
66:3|with how|with bow
66:13|experienced aud|experienced and
67:1|Kraushtaki.|Kraushtuki.
67:1|wei'e|were
67:2|O'arva-virat|C'arva-virat
67:2|Rishahha,|Rishabha,
68:2|Mukauda|Mukunda
68:3|mail|man
68:6|Kacdhapa,|Kac'c'hapa,
68:8|mani!|muni!
68:9|Nlla,|Nila,
68:10|S'aakha.|S'ankha.
69:2|magnanimous hing|magnanimous king
69:2|Ups;|lips;
69:2|Hohini.|Rohini.
69:2|S'aei.|S'ac'i.
69:20|h&t-husband,|her husband,
70:1|TJtpalavata|Utpalavata
70:2|from ray|from my
70:2|Visala'a|Vis'ala's
70:10|brahman,|brdhman,
70:11|heing|being
70:11|"While ho|"While he
70:12|to-gather|together
71:3|Mdra,|s'udra,
71:7|apa.a'tments.|apartments.
71:7|of hev|of her
71:7|ISTaga|Naga
72:4|hand ia|hand in
72:12|thy min|thy mind
72:13|cue!|one!
72:14|"Tlioa|"Thou
72:17|Savas-vati,|Saras-vati,
72:18|moat|most
72:19|Nagft|Naga
72:19|Icing|king
72:20|Kaga|Naga
72:23|Bhagnri.|Bhaguri.
72:23|TJttama's|Uttama's
73:2|Manns.|Manus.
73:2|Vana-vartins,|Vas'a-vartins,
73:2|Mann.|Manu.
74:7|lore,|love,
74:7|insane? Pie|insane? Fie
74:10|Then Taniasa|Then Tamasa
74:10|Taniasa."|Tamasa."
74:11|that, be|that, he
74:12|Avas|was
74:12|Tamnsa,|Tamasa,
74:13|O'aitra,|C'aitra,
75:2|to his father's|to bis father's
75:7|I'om|from
75:9|him BO,|him so,
75:10|that bis|that his
75:11|Jiope|hope
75:11|tliy|thy
75:12|favour T|favour I
75:22|thee aa|thee as
75:24|promise|practiser
75:25|Bevati|Revati
75:25|p'shi|rishi
75:26|ower|power
75:30|Bala-bandliu|Bala-bandhu
75:30|Vasislitha|Vas'ishtha
75:30|l/rddhva-bahu,|Urddhva-bahu,
75:30|Veda-si'i,|Veda-s'ri,
76:1|Oakshuslia.|C'akshusha.
76:1|manv-antafas|manv-antaras
76:2|after hia|after his
76:3|thon|thou
76:3|looks jan|looks on
76:6|liim|him
76:7|Riitha's|Rutha's
76:7|The gum|The guru
76:9|G'aitra|C'aitra
76:9|A'narida.|Ananda.
76:12|chat|that
76:17|C'aksliusha.|C'akshusha.
76:17|name; lie|name; he
76:19|Urii,|Uru,
76:19|song,|sons,
76:19|Tiitha-gas,|Yutha-gas,
76:19|Prasiitas,|Prasutas,
76:20|O'akshusha.|C'akshusha.
77:1|gazed oa|gazed on
77:1|hei'|her'
77:3|Tamnna|Yamuna
77:3|hei-,|her-,
77:9|to Tvashtfi's|to Tvashtri's
77:9|the Snn|the Sun
77:9|Bpeaik|speak
77:9|Tvashtfi's|Tvashtri's
77:9|Shadow-Safijfia|Shadow-Sanjna
77:10|Yis'va-karman|Vis'va-karman
77:10|Kums,|Kurus,
77:10|the Snn, collecting|the Sun, collecting
77:10|Snn,|Sun,
78:2|Saraan,|Saman,
78:2|Tajushes|Yajushes
78:3|Vishna|Vishnu
78:3|Tvashtfi|Tvashtri
78:3|Tliafc|That
78:4|month,|mouth,
78:4|Northerii|Northern
78:5|Mana|Mann
78:6|Yaivasvata,|Vaivasvata,
79:1|ai-e|are
79:1|eons.|sons.
79:1|the Eudras are|the Rudras are
79:1|Sadhyaa,|Sadhyas,
79:3|liigh-souled|high-souled
79:4|Ikshvakn,|Ikshvaku,
80:2|Diptirtiat,|Dipti-mat,
80:3|Mnkhya|Mukhya
80:4|Eriti,|Kriti,
81:1|Savai'ioi,|Savarni,
81:2|Trill|will
81:3|who ai'|who art'
81:6|and tie|and the
81:8|Jcnow--|know--
81:10|gods, ii|gods, it
81:11|Asnras,|Asuras,
81:11|how,|bow,
81:11|ai-t|art
81:12|from bis|from his
81:14|Grazing|gazing
82:1|Asnra|Asuras
82:2|Kuvera'a|Kuvera's
82:2|Rarth's|Earth's
82:2|Yishnu's|Vishnu's
82:2|arras|arms
82:3|ail ter|ail her
82:3|over ail|over all
82:4|sui-rounded|surrounded
82:4|Viclala|Vidala
82:5|spears aud|spears and
82:5|ground; aud|ground; and
83:1|Seeiag|seeing
83:1|chai'ioteer|charioteer
83:2|looked|locked
83:2|lustre-lesa.|lustre-less.
83:2|mounted oil|mounted on
83:3|Yaskala|Vaskala
83:4|with hia|with his
83:4|array,|army,
83:4|huffalo-shape|buffalo-shape
83:5|O'anclika,|C'andika,
83:5|assamed|assumed
83:5|And be|And he
83:6|mekd!|mead!
84:5|O'andika,|C'andika,
84:8|Oi' thy|Or thy
84:10|Svadhd|svadha
84:11|thooght-transoending|thought-transcending
84:13|haye|have
84:15|Ud-gitba!|Ud-githa!
84:16|Thuu|Thou
84:17|Vigonr,|Vigour,
84:19|SVi,|S'ri,
84:28|thon,|thou,
84:30|thon|thou
84:50|Best|rest
85:9|prostrate, lo|prostrate, to
85:10|v:ho|who
85:10|bine-black,|blue-black,
85:18|Hanggr,|Hunger,
85:25|Eeverence|Reverence
85:34|Heverence|Reverence
85:42|Utkrdnti-da.|Utkranti-da.
85:42|Msumbha,|Nis'umbha,
85:43|"Gro|"Go
85:46|here? aud|here? And
85:47|heing|being
85:47|Baityas,|Daityas,
85:47|Siimbha|S'umbha
85:48|Asnras|Asuras
86:1|Taksha|Yaksha
86:1|Dhdmra-locana,|Dhumra-locana,
86:1|Dhumra-lo(?ana,|Dhumra-locana,
86:2|S'umbhar|S'umbha
86:4|p'shi|rishi
87:3|Cauda|C'anda
87:5|C'andia|C'anda
88:1|Dhaumrast|Dhaumras
88:1|S'nmbha,|S'umbha,
88:1|O'anda|C'anda
88:2|S'nmbha,|S'umbha,
88:3|Asnras.|Asuras.
88:4|S'iva-diiti|S'iva-duti
88:4|live. Tet|live. Yet
88:4|S'umblia|S'umbha
88:5|eai-th;|earth;
88:5|S'iva-dliti|S'iva-duti
88:5|Mahe-wara's|Mahes'vara's
88:6|Raktavijaf|Rakta-vija
88:6|O'andika|C'andika
88:6|Mahesvaia's|Mahes'vara's
88:6|this/ise|this foe
88:6|Lead|head
88:6|struck Rakta-vi|struck Rakta-vija
88:7|drank np|drank up
88:7|C'amuiida|C'amunda
89:1|Rakta-Tija|Rakta-vija
89:2|and ori|and on
89:3|Kis'umbha,|Nis'umbha,
89:5|Paitya|Daitya
89:6|S'nmbha's|S'umbha's
89:7|ITisumbha|Nis'umbha
89:7|Dnrga|Durga
89:8|pei-ished|perished
89:8|de-vowed|devoured
89:8|S'iva-dtiti|S'iva-duti
90:5|heing|being
90:6|Porteut-clouds,|Portent-clouds,
91:14|reverence he|reverence be
91:14|Intelligfence|Intelligence
91:22|Vjitra's|Vritra's
91:24|Nariiyani,|Narayani,
91:25|Svadhd,|svadha,
91:39|Nagaa,|Nagas,
91:40|Thov,|Thou
91:46|Vaiprac'lttaf|Vaiprac'itta
91:46|Tas'oda's|Yas'oda's
91:46|Nis'ambha.|Nis'umbha.
92:1|wind, ot|wind, or
92:1|Pisadas.|Pisac'as.
92:1|cals'i,|calm,
92:1|a maa|a man
92:3|Nis'unibha|Nis'umbha
92:4|an(?'who|and who
92:4|iking;|king;
92:4|of th world)|of the world)
93:4|tliat|that
93:4|mine, ' ac|mine, ' and
94:2|Sa-dharmans|Su-dharmans
94:2|Maricis|Maric'is
94:2|Sdvarna,|Savarna,
94:3|Su-kiitin|Su-kritin
94:3|Havish-niat,|Havish-mat,
94:3|Manti.|Manu.
94:3|be th gods,|be the gods,
94:3|Manvrantara,|Manv-antara,
94:4|Yarishtha,|Varishtha,
94:4|Vyisha,|Vrisha,
94:4|Nirmaiia-ratis|Nirmana-ratis
94:4|Vihaii-gamas,|Vihan-gamas,
94:5|Vidiiratha,|Viduratha,
94:5|TJpa-deva,|Upa-deva,
94:5|Tapo-dhfiti|Tapo-dhriti
94:5|Dynti,|Dyuti,
94:5|Kita-dhaman,|Rita-dhaman,
94:6|Nir-ntsuka,|Nir-utsuka,
94:6|Rancya.|Raucya.
95:2|the Pityis|the Pitris
95:2|Pitjis|Pitris
95:3|which M|which is
95:4|Pitjris|Pitris
95:9|Pitjis|Pitris
96:1|wish." Se|wish." He
96:4|of Pitjis.|of Pitris.
96:4|Mabat,|Mahat,
96:4|Visvapafcri|Vis'vapatri
96:4|Tusbti-da,|Tushti-da,
96:4|Pasbti-da|Pushti-da
96:4|Ralya,|Kalya,
96:4|Kalyajjia,|Kalyana,
96:4|Bhiiti-da,|Bhuti-da,
96:4|sate|sake
96:4|S'ddva|s'udra
96:4|Pitis,|Pitris,
96:4|Iraddhas|s'raddhas
96:4|Basatala.|Rasatala.
96:4|unto the Pitjis, whom Nagas,|unto the Pitris, whom Nagas,
96:4|Patdla.|Patala.
96:4|Jcinds|kinds
96:4|vow af|vow of
96:4|unto the Pityis, whom maharshis,|unto the Pitris, whom maharshis,
96:4|dwelt|dwell
97:2|Enc'i|Ruc'i
97:3|Pitria|Pitris
97:3|"Bieverenoe|"Reverence
97:3|joining Lis|joining his
97:5|worlds. Ha|worlds. He
97:5|Rancya|Raucya
97:6|thai|that
97:6|Silly|any
98:1|Pramloea,|Pramloc'a,
99:3|and be|and so
99:3|canses|causes
99:3|Bhiiti,|Bhuti,
99:4|Bh&ti|Bhuti
99:6|Bhdti,|Bhuti,
99:6|"Tea"|"Yea"
99:9|Jita-vedas,|Jata-vedas,
99:10|palled|called
99:10|gracious, Q|gracious, O
99:10|Karalift|Karali,
99:10|lord; ly|lord; by
99:11|Consamer|consumer
100:8|Sanbi|S'anti
100:8|Icnowest,|knowest,
100:9|G'akshushas|C'akshushas
100:10|Rauoya,|Raucya,
101:6|Jana-Zoifca,|Jana-loka,
102:1|Bhnvar-loka;|Bhuvar-loka;
102:4|Vedio|Vedic
102:4|g'iva,|S'iva,
103:1|Torefather|forefather
104:2|S'yeni|S'yoni
104:5|cloud-/orm|cloud-form
104:12|Thau|Thou
105:1|Tbereapon|Thereupon
105:3|Tier|her
105:4|ancient Rio|ancient Ric'
106:1|G'hdyd|C'haya
106:1|Tami|Yami
106:4|brihman.|O brahman.
106:6|G'hdyd|C'haya
106:12|thoughts|thought
106:15|ancient Rio|ancient Ric'
108:1|Viiva-karman|Vis'va-karman
108:3|Suii,|Sun,
108:6|Tamnna|Yamuna
108:9|Tamuna,|Yamuna,
109:7|Talma'a|Yama's
109:8|ore,|are,
109:10|K&ma-rdpa|Kama-rupa
109:10|Gnru-viiila,|Guru-vis'ala,
110:3|fimdy-enduring|firmly-enduring
110:4|thousand-tayed|thousand-rayed
110:12|of Ais|of his
110:12|s'oem|poem
111:2|manv-autara,|manv-antara,
111:2|Man was|Manu was
111:7|Sti-dywmna|Su-dyumna
112:1|Aovm|down
112:1|Tapoi'ati,|Taporati,
112:2|loai'nt|learnt
112:5|king; hui|king; but
113:7|j'm;|him;
113:11|Mdra|s'udra
113:11|mai-ries|marries
114:4|appropriateds'|appropriated'
114:4|tints,|thus,
114:5|rishi. Ho|rishi. He
114:8|Mnds|kinds
115:1|Kala,|Nala,
115:3|haye|have
115:3|girl-oompanions|girl-companions
115:5|ishi,|rishi,
116:4|Kujrimhha?|Kujrimbha?
116:5|Vidiiratha|Viduratha
116:6|therewith be|therewith he
116:10|Knjrimbha|Kujrimbha
116:12|Vatsa-pi'i|Vatsa-pri
116:13|Mai'kandeya|Markandeya
116:14|Ddnava's|Danava's
116:14|hack|back
116:14|Mudd-vati,|Muda-vati,
116:14|pi-ince|prince
116:15|Knjfimbha|Kujrimbha
116:15|Mnda-vati.|Muda-vati.
117:1|Cauda|C'anda
117:1|Bahn,|Balin,
117:5|/our|/four
117:10|Visa-vedin|Vis'va-vedin
120:5|thats'r|that first
120:5|ISaw|Now
121:4|Balds'va|Balas'va
121:4|forths'|forth'
122:1|svayatn-vara.|svayam-vara.
122:1|fen-her|for her
122:1|Karaijdhama|Karandhama
122:6|hards|bards
122:6|seised|seized
123:3|them&shsv|them as her
124:2|Vilala|Vis'ala
124:4|migle-handed|single-handed
124:6|spake:|spoke:
124:7|Karandhamg,,,"O|Karandhama, "O
125:1|must fee|must be
125:7|ITow|Now
126:1|Djidha-kesa|Dridha-kes'a
126:3|hind cf|hind of
126:4|danghte-itt-law ad|danghte-itt-law and
126:4|danghte-itt-law|daughter-in-law
126:6|Bwori,|sword,
126:6|the-pri-ace.|the prince.
127:5|alt:d."|altered."
127:5|theo,|thee,
127:7|pt-inee|prince.
127:7|high-sonled|high-souled
127:8|Wilids|Winds
127:8|Vaguki,|Vasuki,
127:8|Fatala|Patala
127:8|All th.|All the.
127:8|Tumbaru,|Tumburu,
127:9|Marat-tava'|Marut-tava'
128:3|teachers, G|teachers, O
128:5|Bir,(|Sir,
128:5|old, Tam|old, I am
129:1|Ayikshit's|Avikshit's
129:2|acrs'c'e?was|sacrifice was
129:2|dwellin-house|dwelling-house
129:2|a sacrifice on|a sacrificer on
130:1|woi-ld|world
130:1|bh'nd|blind
130:2|p-omise|promise
130:2|huming,|burning,
130:4|Jiim,|him,
130:4|will he|will be
130:5|Kagas|Nagas
130:6|''ord,|word,
130:6|Aviksbi|Avikshi
130:6|who bad|who had
131:1|to bis|to his
131:1|the shy|the sky
131:1|sind|and
131:3|strive net|strive not
131:6|v)ill|will
131:9|not he let|not be let
131:10|heing|being
131:14|tings!'|kings!'
131:14|ai;e|are
131:15|brahmans lie|brahmans live
131:16|mn/fev.|matter.
131:16|Patdia;|Patala;
131:16|Bbavini|Bhavini
131:19|Viri|Vira
131:20|YIra|Vira
131:21|Narishyarita.|Narishyanta.
131:21|Sindhn,|Sindhu,
131:21|Vapush-nxati,|Vapush-mati,
131:21|Sairandlavi,|Sairandhri,
131:21|Eekaya's|Kekaya's
131:21|Fidarbha;|Vidarbha;
131:21|the Mng|the king
132:3|that T|that I
132:4|brdhmans,|brahmans,
132:6|twice-boi?n|twice-born
132:6|Trery|very
133:1|Karishyanta's|Narishyanta's
133:1|mimi's|muni's
133:2|Saiikrandana|Sankrandana
133:2|Caru-karmant ting|Caru-karmant king
133:2|Caru-karmant|C'aru-karman
133:2|Vjisha-parvan,|Vrisha-parvan,
133:6|hrahmans.|brahmans.
133:8|maiden, G|maiden, O
133:8|fm'm|form
133:11|the arrows that|the arrow that
133:11|Daraa|Dama
133:12|Vapash-mat|Vapush-mat
133:12|pj-ince|prince
134:1|sported but|sported with
134:1|Dasarijia|Dasarna
134:3|Vapush-mat, Mng|Vapush-mat, king
134:3|Sankraudana's|Sankrandana's
134:4|evil-soaled|evil-souled
134:4|Snmana ofi|Snmana off
134:6|Asnra|Asura
134:6|K'arishyanta|Narishyanta
135:1|maw,|man,
135:1|fury mil|fury will
135:1|Takshas,|Yakshas,
135:1|Damablazedoat|Dama blazed out
136:2|divelling|dwelling
136:4|with - Me|with - his
136:4|"Gome|"Come
136:5|close-qnarters.|close-quarters.
136:5|chaiiot-rider,|chariot-rider,
136:5|Kakshasas|Rakshasas
136:5|hoi-seman,|horseman,
136:5|Vapnsh-mat.|Vapush-mat.
136:5|Bat Dama,|But Dama,
136:6|tins-men|kinsmen
136:6|way ha|way he
136:6|Vapnsh-mat,|Vapush-mat,
136:7|laising|raising
136:7|muni. Aad|muni. And
137:3|Laiaga|Lainga
137:3|ITaradiya|Naradiya
137:8|many|may
137:9|who ie|who is
137:9|twice-borh|twice-born
137:11|ni.r|nor
137:12|Intelligence|intelligent
137:13|yon!|you!
137:13|evil-miadedness|evil-mindedness
137:13|Saiikhya|Sankhya
137:13|do. Te|do. Ye
81:8|know-- ledge|knowledge
1:4|Pandu P for|Pandu? for
7:4|lord I this|lord! this
7:4|Muni I to be|Muni! to be
7:22|"Go, go, noble|"Go, go, O noble
8:4|rich ia in austerities|rich in fadeless austerities
8:10|Hearing Hearing|Hearing
8:10|execute it r "Thus|execute it?" Thus
8:46|wo aid be|would be
8:48|very S'aivy, this|very S'aivya, this
8:51|O Pate I most|O Fate! most
8:73|Maina and Heron|Maina and the Heron
9:9|fit tingly|fittingly
4:2|read ing,|reading,
10:4|remember. have been|remember. I have been
10:19|brilliant Terrible, Devoid of happiness.|brilliant
10:20|^|
13:4|*|
14:16|Sue 'i-mukha|Suc'i-mukha
15:6|mustard-seed, Tf chickpeas|mustard-seed, chickpeas
16:20|was taken MBbftfld Was h&tkii of life|was bereft of life
16:25|honouring the ascetic|honouring the ascetic lady.
17:2|portion i S'iva|portion of S'iva
18:15|Bravo I ye|Bravo! ye
18:16|destroy F'|destroy?"
20:10|S'atru-j it mounted|S'atru-jit mounted
21:8|thou P and|thou? and
25:5|infatuation with|infatuation with it."
29:3|Andhatamisrall|Andhatamisra
29:4|bali The oblation to the gods. Complete darkness.|bali
29:5|*|
29:6|Kead tasydh for tasyd, Bead mdnavak for mdnavih. |
29:6|^|
30:5|samana' c, he|samana' &c., he
31:5|satis action|satisfaction
32:3|these sho should|these should
34:46|the sacrificial monies to fire|the ceremonies to fire
42:2|to I be uttered|to be uttered
43:2|does I not|does not
45:12|in I mutual|in mutual
45:13| Matra. Mlidha.|
45:14|The Son,|The Soul,
47:11|the" bhiitas;"and the third creation is that of the" vikaras,"ttt "i it|the "bhutas;" and the third creation is that of the "vikaras," and it
48:16|night. Tf As|night. As
49:7|thing. If Eight|thing. Eight
50:12|(ill Fortune)|(Ill Fortune)
50:15|"Thou Thou must|"Thou must
50:17|sky I at|sky at
50:20|dvijas, goblin|dvijas, O goblin
51:5|Parivartaka; a a wise|Parivartaka; a wise
51:13|the ashes the incense|the ashes of the incense
51:33|Likas I in|Likas in
53:3|brahm an.|brahman.
53:18|enjoy ed|enjoyed
55:6|deeds, brahman|deeds, O brahman
59:1|accurately, muni|accurately, O muni
60:3|Ip heir|their
61:7|peacocks they danced|peacocks as they danced
62:2|words, brahman|words, O brahman
63:7|"Save me, Save me! Save me! "Then|"Save me, Save me!" Then
63:8|imprecated on thee|imprecated on thee?
64:2|cursed Tf by|cursed by
66:6|quit thy life P|quit thy life?
68:6|mind. If He|mind. He
68:8|affec- tion|affection
69:2|V? There|There
69:3|forthwith I Deliberate|forthwith! Deliberate
69:7|bring her back F|bring her back?
70:1|lady P tell|lady? tell
71:4|what shall do|what shall I do
73:4|those If Manus|those Manus
74:7|"' No doe am ' saidst|"'No doe am I' saidst
75:2|evil deeds I Happy|evil deeds! Happy
75:2|com., mended|commended
75:6|fall quickly I|fall quickly!
75:8|hermitage, muni|hermitage, O muni
77:8|spoke i. Yama|spoke. Yama
77:8|spoke:—I Yama spoke:|spoke: Yama spoke:
78:2|delight, some eulogy|delightsome eulogy
83:2|C 'amara's|C'amara's
84:7|A suras?|Asuras?
84:38|To what my this|To what may this
85:5|her! If Reverence|her! Reverence
85:10|reach ed',|reached,
85:15|Intellect, Jf Reverence|Intellect, Reverence
85:44|unto wedlock with|unto wedlock with me.
87:1|O'an da|C'anda
88:6|from ai Asura's|from that Asura's
89:2|arrows fe on|arrows fell on
89:3|C'and ika|C'andika
90:6|regions of the sky|regions of the sky.
91:16|thee I O|thee! O
91:16|thee I O|thee! O
91:16|thee I O|thee! O
91:20|man lion form|man-lion form
95:6|per oi-ming|performing
96:3|spoke i|spoke.
96:4|student-, ship|studentship
99:11|thou 'Ji art|thou art
104:4|Praja-pa ti,|Praja-pati,
104:5|reverently I The|reverently! The
104:7|gazed O brahman.|gazed upon, O brahman.
104:7|day I O thou|day! O thou
109:9|king'is li e.|king's life.
109:12|Uivakara,|Divakara,
110:12|O brahman If|O brahman!
112:6|became a|became a s'udra.
113:11|Brahman s,|Brahmans,
119:8|world of Indra|world of Indra.
121:4|suffer ing,|suffering,
124:13|ad- adorned|adorned
125:7|mother O is|mother is
126:8|delivered! i;|delivered!
127:8|pre-: ceded|preceded
127:8|that boy, "As|that boy, saying, "As
128:4|Visa la|Vis'ala
129:2|enjoy, ments.|enjoyments.
130:2|oui-- selves|ourselves
131:1|father. G While|father. While
132:3|that not feasible|that is not feasible
133:2|great in I strength|great in strength
133:3|Dama's Vi side|Dama's side
134:3|stage FJ Tell me! "The|stage? Tell me!" The
135:1|wrath fully,|wrathfully,
135:1|accompanied as is by|accompanied as he is by
137:3|dell clared|declared
137:5|i;— Both|Both
126:1|"Save me / Save me.'"|"Save me! Save me!"
126:3|every hind of oraa,- U meut,|every kind of ornament,
135:1|such as / am,|such as I am,
64:2|saying, ' Grieve|saying, 'Grieve
110:8|done to"" me|done to me
67:1|Dj'uti-mat|Dyuti-mat
67:2|Vipascit|Vipas'-c'it
67:2|Niscara|Nis'c'ara
67:2|his manvantara lasted|his Manv-antara lasted
67:2|Mawjj-antara|Manv-antara
96:4|Su-kalin+ S'udras|Su-kalin s'udras
34:59|for thee V he|for thee!' he
12:4|Human Very terrible. Darkness.|Human
12:5|^|
53:8|*|
65:1|CUT| adjective meaning
65:2|^|
69:1|manv-antara at length and also|O brahman, thou hast described to me the Svaroc'isha manv-antara at length and also
81:14|gazing then|Gazing then
102:1|CUT| and the Bhuvar-loka; and the meaning
102:2|^|
52:2|Svadhd,|Svadha,
99:2|Bhiiti,|Bhuti,
132:4|brdhmans|brahmans
6:2|Bignonia treesft in|Bignonia trees in
8:20|a/rising|arising
8:38|very direj with|very dire with
24:15|without the A Daitya. B.ead dariajfose for dariaya te? weapons|without the weapons
28:5|obed/ient|obedient
31:12|a irdddha|a s'raddha
32:6|the iraddha|the s'raddha
33:1|the irdddha|the s'raddha
33:2|the irdddha|the s'raddha
38:2|O brdhman|O brahman
41:6|Sam-ana jff the ourtli to|Sam-ana; the fourth to
44:6|pro-.perty|property
47:7|upwards;++ it|upwards; it
49:5|housesj by|houses by
49:8|laboriously;ttt and|laboriously; and
49:8|by modem men|by modern men
51:34|permanently/.|permanently.
52:2|and fdana,|and Is'ana,
61:23|illustrious brdhman|illustrious brahman
68:9|constructs ponda and|constructs ponds and
70:10|excellent brdhman|excellent brahman
70:14|some /former|some former
75:18|the ishi prepared|the rishi prepared
79:5|best o/ munis|best of munis
81:4|wife© and|wife and
84:33|slain /foes|slain foes
96:3|the Pityis, O brdhman|the Pitris, O brahman
97:6|the brahmaus as|the brahmans as
99:11|obtain /rom|obtain from
108:1|beauti- ful|beautiful
109:9|O hr&bman|O brahman
117:5|his /four|his four
124:1|been/ captured|been captured
126:3|save me /"|save me!"
127:7|O muni/ Prince|O muni. Prince
130:3|forI do|for I do
133:7|Gandharva/orm|Gandharva-form
131:16|S'poke ' I was|spoke: I was
50:7|husband Sata-rupa|husband S'ata-rupa
74:13|and Santa, Danta|and S'anta, Danta
1:4|daughter Kyishna the|daughter Krishna the
1:6|thee, OJaimini,|thee, O Jaimini,
80:4|shall be kins's.|shall be kings.
1:13|the purple 'iva,|the purple S'iva,
21:3|struck the hoar with|struck the boar with
21:3|quick-paced hoar|quick-paced boar
59:6|resembles a hoar in|resembles a boar in
21:19|Fie on the Birth of|Fie on the birth of
21:19|is the Birth of|is the birth of
101:6|Mahar-Zo&a|Mahar-loka
101:6|Satya-Zofto|Satya-loka
101:6|Bhuvas,( and|Bhuvas, and
101:3|eternal.- The|eternal. The
137:3|Pur&na|Purana
73:2|Sn-s'anti|Su-s'anti
73:3|that Mann of|that Manu of
4:3|this kind. the world|this kind: the world
4:9|appearance and, disappearance|appearance and disappearance
4:8|in a. pilgrimage|in a pilgrimage
73:3|renowned, I like|renowned, like
61:9|noble brahman By love,|noble brahman. By love,
61:9|"WHo then|"Who then
61:9|despise me How|despise me! How
61:13|youth! "Having|youth!" Having
61:23|the Vedio rites|the Vedic rites
39:9|called ' dharana' or|called 'dharana' or
126:3|Dyidha-ies'a|Dridha-kes'a
126:6|Daaavar|Danava
126:7|all the 'gods|all the gods
126:7|well done! "The gods|well done!" The gods
126:7|a boon! ' and|a boon!" and
126:11|this? "And she|this?" And she
126:11|Gangahradat|Gangahrada
126:11|be done! ' And when I said, ' Be it so,'|be done!' And when I said, 'Be it so,'
105:3|Sausumna from, out of|Sausumna from out of
2:12|must he some|must be some
30:3|must he worshipped|must be worshipped
30:4|must not he performed|must not be performed
42:6|imperfect religions devotion|imperfect religious devotion
43:5|as ai adept|as an adept
50:11|was horn of her|was born of her
50:22|kinds of com whether|kinds of corn whether
64:2|knowledge aud myself|knowledge and myself
72:23|So lie was|So he was
75:27|Of Mann Svayambhuva's|Of Manu Svayambhuva's
81:2|righteously oi' not|righteously or not
86:4|And be severed|And he severed
94:5|shall he the gods|shall be the gods
96:3|to the Pityis on|to the Pitris on
131:9|thou not he killed|thou not be killed
81:3|coming here? "Why|coming here? Why
81:3|full of Sorrow|full of sorrow
81:3|in mind? "Hearing|in mind?" Hearing
81:4|those Covetous folk|those covetous folk
81:7|O est of munis|O best of munis
81:8|know what, is true|know what is true
81:10|and" seeing|and seeing
81:10|Hail's eyes|Hari's eyes
81:11|Brahma spoke;|Brahma spoke:
81:11|dominion of sleep, Who|dominion of sleep. Who
81:13|by me! "What need|by me! What need
137:6|divine Fore-" father|divine Fore-father
137:7|by sages,!" the|by sages, the
137:9|no gift must he made|no gift must be made
137:11|against him, Aspiring|against him. Aspiring
137:13|from you! "After|from you!" After
26:9|to they second son|to thy second son
26:10|the "king,|the king,
26:12|obtain, the fruit|obtain the fruit
27:2|from good; counsel|from good counsel
27:3|let him, fight|let him fight
27:6|protecting Creatures|protecting creatures
112:3|who are ignorant, Invoke|who are ignorant. Invoke
115:3|in"; the forest|in the forest
115:5|great;—rishi|great rishi
65:5|with-. out bashfu|without bashfu
32:2|raja-lyamakat grain|raja-s'yamaka grain
32:12|our month-ly|our monthly
32:14|the.!Adityas|the Adityas
131:14|O noble kings!' Ye|O noble kings! Ye
131:22|great in strength-His|great in strength. His
131:15|' Ifovv Vlra appi'oaching, her son said this,-" At my word|Now Vira approaching, her son said this,—"At my word
131:15|the Ifagas.' That|the Nagas. That
43:9|meeting with thee. Sir!|meeting with thee, Sir!
43:10|so also is Kami's lord|so also is Kas'i's lord
119:5|csbttle-heeping|cattle-keeping
43:13|the kshatriyas. "When his|the kshatriyas. When his
43:11|"Depart-O king!|"Depart, O king!
# ===== Reader B (cantos 47-92): full reading against the page images and the other OCRs; hand-time text =====
# read-B: proofreading cantos 47-92 (reader B). Format as extra.txt: canto:verse|was|now   (# lines are comments)
# TESTED: all 323 rows were appended to the end of MP_VOTE in a sandbox copy of scripts/import-puranas.ts and the full
# markandeya import was run there: 0 "did not apply". Verse numbers and "was" strings are the hand-time text (after the
# vote rows, before tidy) - so canto 53 rows from 53:9 up and canto 65 rows are +1 against the published JSON numbering.
# Side effects seen in that run (spell() recount): Raucya -> Rauc'ya in cantos 94/97/98/100 (+ titles), Pfithu-sravas ->
# Pfithu-s'ravas in 94; 51:12 is dropped (its text moves into 51:11), so canto 51 has one verse fewer.
# 47
47:3|Padma Mahd-halpa|Padma Maha-kalpa
# ^ OCRs: Maha-kalpa (the-markandeya), index "Padma maha-kalpa, 228"
47:3|Tken with|Then with
# ^ all four other OCRs "Then"
47:8|they are" arvak-srotas;"|they are "arvak-srotas;"
# ^ quote placement
47:11|and" tairyag-yonya."|and "tairyag-yonya."
# ^ quote placement (OCRs: and " tairyag-yonya.")
47:11|is" "anugraha"|is "anugraha"
# ^ doubled/misplaced quote; OCRs: creation is "anugraha"
47:11|"Kanmara."|"Kaumara."
# ^ two OCRs Kaumara
# 48
48:8|said" let us preserve|said "let us preserve
48:8|said" let us devour|said "let us devour
# ^ quote placement
48:13|left month|left mouth
# ^ page image n281 (p.236): "left mouth"
48:13|verse,-- the anu|verse, the anu
# ^ page image n281: "sacrificial verse,† the anu-shtubh" (footnote mark read as --)
48:16|"Whatever actions|Whatever actions
# ^ page image n281: no quote
48:16|other pei-iods|other periods
# ^ page image n281
# 49
49:7|a para houses the mote|a para sukshma, the mote
49:7|equal an sukshma, or fingerbreadth|equal an angula or finger-breadth
# ^ all OCRs: "A minute atom, a para sukshma, the mote in a sunbeam" ... "Eight barley-corns equal an angula or finger-breadth" (finger-|breadth at line end; OCR keeps finger39 breadth)
49:7|the utmost "measure|the utmost measure
# ^ stray quote, absent in 4 OCRs
49:8|the pura,! and the khetaka, the droni-mukhaj likewise|the pura, and the khetaka, the droni-mukha likewise
# ^ footnote marks read as ! and j
49:8|and slope" down|and slope down
# ^ stray mark; 4 OCRs no quote
49:8|dwelling placet which|dwelling place which
# ^ footnote mark (placet+ in OCR)
49:11|brahman-Moreover|brahman. Moreover
# ^ OCRs: brahman.* Moreover
49:12|the seven teen classes|the seventeen classes
# ^ page image n290: "seven|teen" split at the line end, no hyphen (same word as "seventeen classes" above)
49:12|besides, [which are|besides, which are
# ^ page image n289: a stray raised mark before "which", no closing bracket anywhere (printing blemish; drop if you prefer the print's mark)
49:15|Prajapatyaf is|Prajapatya is
# ^ footnote mark (OCR "japatyaf"/"jdpatyat")
49:15|the abode, of Brahma|the abode of Brahma
# ^ 2 OCRs no comma (speck)
# 50
50:3|"When all that|When all that
# ^ stray quote; other OCRs none
50:7|S'ata-rdpa, who|S'ata-rupa, who
50:7|Riddhi and Prasliti.|Riddhi and Prasuti.
50:7|Praja-pati Rac'i took|Praja-pati Ruc'i took
# ^ name as in the same verse (Ruc'i, Prasuti)
50:9|Bhrigu, Bhavat and|Bhrigu, Bhava and
# ^ footnote mark: OCRs "Bhavat"/"Bhavaf" = Bhava + dagger (Sati married Bhava)
50:9|and Sr to Darpa|and S'ri to Darpa
# ^ OCRs "Sr\\\", "STi'ill", "Sril|" = S'ri + footnote mark
50:9|Bodha ("Wisdom)|Bodha (Wisdom)
# ^ stray quote; 4 OCRs none
50:9|Kshema (Rase)|Kshema (Ease)
# ^ 3 OCRs Ease
50:11|Now Himsar (Injury)|Now Himsa (Injury)
# ^ footnote mark; index "Himsa pfn. 250"
50:11|was horn of her|was born of her
# ^ b/h misread (2 OCRs born)
50:14|And another! famed|And another famed
# ^ footnote mark (OCR anothert)
50:14|Brahma to ea, all|Brahma to eat all
# ^ 3 OCRs "to eat all beings"
50:17|shall he men's houses|shall be men's houses
# ^ 2 OCRs be; the h/b swap
50:17|utter amaze - ment|utter amazement
# ^ line-end hyphen (amaze-|ment)
50:17|shall he for thy nourishment|shall be for thy nourishment
# ^ OCR the-markandeya "shall be"; h/b swap
50:18|religions hypocrites|religious hypocrites
# ^ 3 OCRs religious
50:19|saying" this is for thee."|saying "this is for thee."
# ^ quote placement
50:19|the Vaisvadeva ceremony|the Vais'vadeva ceremony
# ^ main OCR "Vai^vadeva", another "Vai4yadeva": the s' mark (^/4 = s')
50:22|those men who'feed|those men who feed
# ^ speck; 5 OCRs "who feed"
# 51
51:1|saw a c'anclala at|saw a c'andala at
# ^ OCRs c'andala / c'an^ala
51:3|Dantakrishtif taking|Dantakrishti taking
# ^ footnote mark
51:4|called TJkti, and|called Ukti, and
# ^ name (Ukti, 51:1, 51:21)
51:11|fellow-caste-people—Ganda-pranta-rati, the Reveller in the borders of the cheeks.|fellow-caste-people—she is Virodhini. One should secure protection from her by offering the bali, by enduring outrageous language, and by observing the s'astras and Virtuous Custom.
51:12|*|
# ^ page image n304 (p.259) + OCRs: the page's footnotes (Ganda-pranta-rati, the Reveller in the borders of the cheeks. / Garbha-han, the Foetus-destroyer. / The Crop-destroyer.) were taken into the text; the print runs "fellow-caste-people||—[p.260] she is Virodhini.* One should secure protection from her by offering the bali, ..." in one paragraph. Row 51:12 "*" with empty text drops the old 51:12 (its real words are now in 51:11). If 51:12 has other rows in the vote table, check they still make sense.
51:17|And Yijdpaharinitt is|And Vijapaharini is
# ^ OCRs Vijapaharinift / Vij4paharinitt = Vijapaharini + footnote mark
51:20|counsel of Mahe-vara let|counsel of Mahes'vara let
# ^ OCRs Mahe^vara / Mahesvara / Maheévara: the s' mark
51:21|son Kalajiliva who|son Kala-jihva who
# ^ OCRs "Kala-|jihva" across a page turn (3 OCRs jihva); hyphen as in the other compound names
51:28|wherever the ball is not offered|wherever the bali is not offered
# ^ bali offering
51:29|Tamah-prac'c'hddaka (Gloomenveloper)|Tamah-prac'c'hadaka (Gloomenveloper)
# ^ d for accented a (same name spelt Tamah-prac'c'hadaka at the end of the verse)
51:32|or pestle when it|or pestle, when it
# ^ page image n311 (p.266)
51:32|called Jata-harini very terrible|called Jata-harini; very terrible
# ^ page image n311
51:33|eight tribes of O'andalas|eight tribes of C'andalas
51:33|by hunger and ra one another|by hunger, and ran at one another
# ^ page image n311: "possessed by hunger, and ran at|[p.267] one another"
51:34|Now Vija-hdrini, who|Now Vija-harini, who
51:35|are" the offspring|are the offspring
# ^ stray quote; the-markandeya OCR none
# 52
52:3|for his wife and through|for his wife; and through
# ^ 5 OCRs "wife[mark] ; and through"
52:4|Dhatri and Vidhdtri, and to|Dhatri and Vidhatri, and to
52:4|the two gods. Dhatri and|the two gods Dhatri and
# ^ page image n314 (p.269): no stop; a speck in the margin by the verse number
52:5|Veda-siras is my son|Veda-s'iras is my son
# ^ page image n314: Veda-śiras
52:5|born of Dhiiijiravati.|born of Dhumravati.
# ^ page image n314: Dhumravati (this copy already printed right; matches Pargiter's corrigenda)
52:9|without blemish. Soma,|without blemish, Soma,
# ^ 4 OCRs comma
52:10|Priti: Tanavah. The eight regions of the sky. he was|Priti: he was
# ^ OCRs: page foot "by his wife Priti:" then footnotes "* Tanavah. † The eight regions of the sky." then p.270 "he was known as Agastya" (footnotes taken into the text)
52:12|wife of Kratuf; she|wife of Kratu; she
# ^ footnote mark
52:14|and S'uci who pervades|and S'uc'i who pervades
# ^ 4 OCRs S'uc'i / Suc'i
# 53
53:3|Savarnas and Rauo'ya, and|Savarnas and Rauc'ya, and
# ^ OCR Rauc'ya (and Rauc'ya Manv-antara elsewhere)
53:9|Kus'ottara, Medhdvin, and|Kus'ottara, Medhavin, and
53:10|and Dnndubhi who|and Dundubhi who
53:13|country, then Sisira, Sukhodaya|country, then S'is'ira, Sukhodaya
# ^ OCRs S^isira / S'isira / S'i^ira: both s' marks
53:15|Agnidhra at the first O brahman|Agnidhra at the first, O brahman
# ^ 4 OCRs comma
53:15|named Nabhi his younger|named Nabhi; his younger
# ^ the-markandeya OCR "Nabhi; his"
53:15|son was Vasya; the|son was Vas'ya; the
# ^ OCRs Ya4ya / Vagya (4 and g are those OCRs' s' mark)
53:15|called Hiranya: the seventh|called Hiranya; the seventh
# ^ 2 OCRs semicolon, as the other members of the list
53:15|the eighth was known as Bhadralva|the eighth was known as Bhadras'va
53:15|ninth was Ketn-mala.|ninth was Ketu-mala.
# ^ page image n319 (p.274) also confirms Bhadras'va
53:16|the mountain Himat; and|the mountain Hima; and
# ^ page image n319: "Hima†" (footnote mark), as 53:16 "Hima"
# ^ 3 OCRs Ketu-mala (54:4 Ketu-mala)
# 54
54:2|Plaksha, Salmala, Kus'a|Plaksha, S'almala, Kus'a
# ^ OCRs S^almala (x2), Sialmala: the s' mark
54:2|and the Pushkara-dvipa, They|and the Pushkara-dvipa. They
# ^ 2 OCRs full stop
54:3|constitution of Jambu-dvfpa;|constitution of Jambu-dvipa;
54:3|yojanas in length J; they|yojanas in length; they
# ^ footnote mark
54:5|the other Loka-pdlas;|the other Loka-palas;
54:6|and Su-parsvaf; they|and Su-pars'va; they
# ^ footnote mark; spelling as later in the verse (Su-pars'va)
54:7|mountain Grandha-madana, are|mountain Gandha-madana, are
54:7|gold called Jambti-nada.|gold called Jambu-nada.
# 55
55:2|Mandara, Venn, Tamasa|Mandara, Venu, Tamasa
# ^ OCRs Vepu / Venu
55:3|The mountain S'ikliara with|The mountain S'ikhara with
55:3|and Sa-mdla, and Vasa-dhdra, Ratna-vat|and Sa-mula, and Vasu-dhara, Ratna-vat
# ^ page image n324 (p.279): "Sa-mula, and Vasu-dhara"; index "Vasu-dhara mt."
55:3|Panc'a-s'aila, Kaildsa, and|Panc'a-s'aila, Kailasa, and
55:4|mountain Sahasra-sikhara,|mountain Sahasra-s'ikhara,
# ^ page image n324: Sahasra-śikhara
55:5|mountain Hanisa-nabha, and|mountain Hamsa-nabha, and
# ^ page image n324: Hamsa-nabha
55:6|mental agitation. '|mental agitation.
# ^ stray mark; 4 OCRs none
# 56
56:2|by its name Sitd, flowed|by its name Sita, flowed
# ^ Sita (OCRs SitA / Sita)
56:3|mountain Sikhara,!! and|mountain S'ikhara, and
# ^ OCRs S'ikhara,|| (footnote mark); 55:3 S'ikhara
56:3|mountain Hima-vat, There|mountain Hima-vat. There
# ^ 3 OCRs full stop
56:4|mountain Tri-sikha; and|mountain Tri-s'ikha; and
# ^ OCRs Tri-6ikha / Tri-^ikha: the s' mark
56:5|to mount Su-panna also|to mount Su-pars'va also
# ^ page image n327 (p.282): Su-pars'va
56:5|to mount S'ankha-klita;|to mount S'ankha-kuta;
# ^ page image n327
56:6|in Jambu-dvfpa. In|in Jambu-dvipa. In
56:6|all the Other countries|all the other countries
56:6|high diversities' of condition|high diversities of condition
56:6|eight countries-men enjoy|eight countries men enjoy
# ^ all three: page image n327
# 57: no confirmed errors (names checked against the OCRs and the book's index where they could be found; see report)
# 58: no confirmed errors (58:20 "Yenas": 3 OCRs Yenas, main OCR Tenas; left as typed)
# 59
59:1|And Now indeed|And now indeed
# ^ page image n432 (p.387)
59:2|Bhadras'va, -which is|Bhadras'va, which is
59:2|mountain Deva-kdta.|mountain Deva-kuta.
# ^ Deva-kuta (54:6)
59:3|which ai;e offshoots|which are offshoots
59:6|lives in Bhadrds'va.|lives in Bhadras'va.
# 60
60:1|and the women" are born|and the women are born
# ^ stray mark; 2 OCRs none
60:4|and are pure! they|and are pure; they
# ^ 4 OCRs semicolon
# 61
61:3|bank of the Varnna;|bank of the Varuna;
# ^ 4 OCRs Varuna
# 62
62:1|Markandeya |Markandeya spoke:
62:1|Kow as the young|Now as the young
# ^ page image n443 (p.398): "Markandeya spoke: / Now as the young brahman"
62:1|with it STinnoimtiiig him|with it surmounting him
# ^ OCRs snrmoimtiDg / gurmounting = surmounting (page turn)
62:1|as he had mentioned, Now she|as he had mentioned. Now she
# ^ 3 OCRs full stop
62:3|shall gain her?'. She|shall gain her. She
# ^ 2 OCRs "gain her. She"
62:5|slender-waisted ted maiden|slender-waisted maiden
# ^ page image n446 (p.401): "slender-|waisted maiden?"
62:5|fallen into-a strait|fallen into a strait
# ^ page image n446
62:7|*|Kali spoke:\nThou must not gaze on me while we meet in union in the wood to-day; thou must close thine eyes, O lady with beautiful brows, the while thou dost unite with me.
# ^ page image n446: heading "Kali spoke:" on its own line (whole verse rewritten only to put the line break in)
62:8|So be it as ' is good to thee!|So be it as ’t is good to thee!
# ^ page image n446 + 5 OCRs: "So be it as 't is good to thee!" (typographic ’ used so the tidy pass, which drops an unmatched opening ' before a small letter, keeps it; use ' if you prefer and protect it)
# 63
63:1|him a loving, dismissal.|him a loving dismissal.
# ^ speck; 4 OCRs no comma
63:4|Indivara, Mano-ramaby name;|Indivara, Mano-rama by name;
63:4|through thy Want of forbearance|through thy want of forbearance
# ^ 5 OCRs "want"
63:4|light on one "of you|light on one of you
# ^ stray mark; 5 OCRs none
63:5|So on my track also a mightly Rakshasa|So on my track also a mighty Rakshasa
# ^ the print (p.403) has "mightly"; Pargiter's corrigenda: "P. 403, l. 12, for mightly read mighty" (drop this row if corrigenda are not applied)
63:5|to Svayambhuva originally Svayambhuva gave|to Svayambhuva originally; Svayambhuva gave
63:5|chief of the Siddhas he moreover|chief of the Siddhas; he moreover
63:5|my mother's father he again|my mother's father; he again
# ^ 4 OCRs semicolons at the three places
63:6|"Tea!" then quoth he|"Yea!" then quoth he
# ^ 2 OCRs Yea (T/Y misread)
63:7|delay thy being devoured? Seeing|delay thy being devoured?" Seeing
# ^ closing quote: 3 OCRs devoured ?"
63:7|"Be gracious let the weapon|"Be gracious; let the weapon
# ^ the-markandeya OCR "gracious }" (a semicolon)
63:9|the science of the A'yur-veda|the science of the Ayur-veda
63:9|myself invisible J, O sinless|myself invisible, O sinless
# ^ footnote mark
# 64
64:1|I. offer thee|I offer thee
64:1|do thou, accept me|do thou accept me
# ^ 5 OCRs no comma
64:2|spoke these words "A youthful brahma-darin|spoke these words—"A youthful brahma-c'arin
# ^ 4 OCRs "words—"; the-markandeya "brahma-éarin" (é = c'); brahma-c'ari 50:19
64:2|in the Vedas and Vdaiigas.|in the Vedas and Vedangas.
64:2|wax again J, I have|wax again, I have
# ^ footnote mark
# 65
65:1|enjoyment, s-weets and melodies|enjoyment, sweets and melodies
65:3|said to a hen-cakravaka who|said to a hen-c'akra-vaka who
# ^ OCRs hen-dakra-vaka / hen-éakra-vaka (c' mark), as "hen-c'akra-vaka" later in the verse
65:3|"Happy is this man, -exceeding|"Happy is this man, exceeding
65:3|attendant might he.|attendant might be.
# ^ h/b swap; the-markandeya OCR "be"
# 66
66:1|by the hen-cakravaka and the buck|by the hen-c'akra-vaka and the buck
# ^ same word as 65:2 (OCRs hen-cakra-vaka / hen-éakra-vaka)
66:2|called Nandavafci, which|called Nanda-vati, which
# ^ "Nanda-|vati" across a page turn; compound hyphen as Kala-vati, Muda-vati
66:13|*|The female duck replied:\nWhat time is unfit for pleasures? The world is all composed of pleasures. Brahmans with souls subdued perform sacrifices in order to get pleasures. Moreover people of discrimination, being eager for pleasures experienced and not yet experienced, both give alms and perform the full round of righteous acts. Why then dost thou not wish for pleasures? Pleasure is the reward of effort among men who have discrimination and among brute animals, how much more among those who have subdued their souls?
# ^ heading on its own line, as every other speech heading (OCRs "The female duck replied :" then verse number 33); whole verse rewritten only to put the line break in
# 68
68:2|Nila, and Sarikha is the eighth|Nila, and S'ankha is the eighth
# ^ OCRs S^arikha / S^anklia / S'aiikha; S'ankha in 68:10
68:9|pearls, coral, and, shells|pearls, coral, and shells
# ^ speck; 3 OCRs no comma
68:9|Nidhi named Nila, persists|Nidhi named Nila persists
# ^ 2 OCRs no comma
# 69
69:3|and said,—"- O door-keeper!|and said,—"O door-keeper!
# ^ stray dash; 4 OCRs none
69:8|with the door-fastened, O king|with the door fastened, O king
# ^ 5 OCRs "door fastened"
69:8|this thou, Sir, as knowest.|this thou, Sir, knowest.
# ^ "as" is the margin verse number 28 (OCRs "a8", "28", "2^8")
69:8|levy of a sixth, part|levy of a sixth part
# ^ 5 OCRs no comma
69:14|come here. Sir; and|come here, Sir; and
# ^ 5 OCRs comma
69:15|what I ask thee I|what I ask thee!
# ^ 3 OCRs "thee!"
# 70
70:1|of Su-sarman Vaisali?|of Su-sarman Vais'ali?
# ^ the-markandeya OCR "Vaiséali" (é = s'); his father is Vis'ala (70:2)
70:7|brought the bi-ahman's wife here, O nightstalker?|brought the brahman's wife here, O night-stalker?
# ^ "night-|stalker" at a line end (main OCR "night15 sta-"); night-stalking elsewhere
70:8|other Rakshasas, But we|other Rakshasas. But we
# ^ 3 OCRs full stop
# 71
71:3|Ask me here" what must I do?"|Ask me here "what must I do?"
# ^ quote placement
71:7|The Rishi spoke:|The rishi spoke:
# ^ 2 OCRs "The rishi spoke:" (as the other headings in the canto)
71:7|In. Patala is|In Patala is
# ^ speck; OCRs "In Patala"
71:10|"When thou didst take|When thou didst take
# ^ stray quote (never closed); the-markandeya OCR none
# 72
72:4|away with her! "Why dost|away with her! Why dost
# ^ stray quote; 5 OCRs none
72:8|I will perform, the Mitra-vinda|I will perform the Mitra-vinda
72:8|sacrifice for thee, Fetch|sacrifice for thee. Fetch
72:10|night-roaming Bdkshasa.|night-roaming Rakshasa.
72:14|"Thou shalt become dumb, "and she|"Thou shalt become dumb," and she
# ^ quote placement
72:19|information Nahda sped|information Nanda sped
# ^ Nanda (71:7)
72:19|to the city, Then the|to the city. Then the
72:19|a son great in Valour|a son great in valour
72:19|devoted, to the practice|devoted to the practice
72:21|at the period, of full-moon|at the period of full-moon
72:23|famed as Aattama by name|famed as Auttama by name
# ^ Auttama (72:22)
# 73
73:2|O best of munis now they were|O best of munis: now they were
# ^ 5 OCRs colon
# 74
74:1|the Vitasta,' illustrious|the Vitasta, illustrious
74:2|within that forest: -" Why dost thou touch my back with trembling hand P|within that forest:—"Why dost thou touch my back with trembling hand?
# ^ dash misread; "P" is the OCR's usual "?"
74:4|union with thee?",|union with thee?"
74:5|Dpdha-dhanvai;i's daughter-.|Dridha-dhanvan's daughter.
# ^ garbled name (OCR p/ri, i;i = n with dot)
74:7|rishi Nirvriti-cakshus, by|rishi Nirvriti-c'akshus, by
# ^ the-markandeya "Nirvriti-éakshus" (é = c'); c'akshus as in C'akshusha
74:10|darkness, Jience he shall|darkness, hence he shall
74:11|observing thus his own" righteousness|observing thus his own righteousness
74:11|to the worlds, "which he had won|to the worlds, which he had won
# ^ stray marks
74:13|Janu, Jahgha and others|Janu, Jangha and others
# ^ the-markandeya OCR Jangha
# 75
75:1|Markandeya spoke;|Markandeya spoke:
75:1|about his birth, There was|about his birth. There was
75:1|even from his sons very birth|even from his son's very birth
# ^ 4 OCRs son's
75:1|leprosy and other (diseases.|leprosy and other diseases.
# ^ stray mark; 5 OCRs none
75:2|trouble to bis father's|trouble to his father's
75:2|depends on our son, A bad son|depends on our son. A bad son
# ^ 3 OCRs full stop
75:2|old age on Lis parents.|old age on his parents.
75:3|"With his thoughts thus|With his thoughts thus
# ^ stray quote; 4 OCRs none
75:7|in that same land, Now seeing|in that same land. Now seeing
75:7|upon a bridegroom" equal|upon a bridegroom equal
75:12|The king spoke;|The king spoke:
75:22|muni Rita-vae perform|muni Rita-vac perform
75:27|I am sprung, O muni. i choose|I am sprung, O muni. I choose
# ^ 3 OCRs "muni. I choose"
75:30|Vas'ishtha who Was thoroughly|Vas'ishtha who was thoroughly
# 76
76:2|seest something-bright!|seest something bright!
# ^ 3 OCRs no hyphen
76:3|their own Bel-interest, were busy over me, even SO thou|their own self-interest, were busy over me, even so thou
# ^ OCRs self-interest (main "Belf-interest" + footnote mark)
76:3|callest me" dear child" and" lovely darling."|callest me "dear child" and "lovely darling."
# ^ quote placement
76:6|and spoke thus "Which of|and spoke thus—"Which of
# ^ 5 OCRs "thus—"
76:10|A'nanda spoke:|Ananda spoke:
76:12|Hence I Say,|Hence I say,
76:12|that it should ie otherwise|that it should be otherwise
76:17|formei'ly he was known|formerly he was known
76:18|daughter of king TJgra,|daughter of king Ugra,
76:19|were named A'ryas;|were named Aryas;
# ^ OCRs Aryas (accent mark read as ')
# NOTE 76:7: the print reads "Vi-kranta's chief queen, Haimini by name" (main OCR; 76:10 Haimini twice). The text has "Jaimini" because MP_NAMES maps Haimini -> Jaimini in tidy; a row cannot fix it - the MP_NAMES entry needs to skip this canto (or be dropped if Haimini is not otherwise a misread of Jaimini).
# 77
77:1|by name Safijna. The Sun|by name Sanjna. The Sun
77:1|And Safijna used to shut|And Sanjna used to shut
77:1|spoke sharply to Safijna—|spoke sharply to Sanjna—
77:1|O silly one, thou, shalt therefore|O silly one, thou shalt therefore
# ^ Sanjna (OCR "Safijna" for the n-tilde); 4 OCRs no comma after "thou"
77:3|even as to the Sun And though|even as to the Sun. And though
77:6|went to the the Northern Kurus|went to the Northern Kurus
# ^ page image n502 (p.457) "Northern Kurus" (the doubled "the" spans the page turn)
77:7|Now the Shadow-Safijfia was very|Now the Shadow-Sanjna was very
77:7|O brahman, the Shadow-Safijfia in anger|O brahman, the Shadow-Sanjna in anger
# ^ page image n502
77:8|*|Markandeya spoke:\nYama, terrified on hearing the curse that his mother had pronounced on him, went to his father and falling prostrate before him spoke:—\nYama spoke:\nO father, this great marvel was never seen by any one, that a mother casting love away imprecates a curse on her son. She is not mother to me in the same way as Manu calls her his mother; no mother would abandon her good qualities even towards sons devoid of good qualities.
# ^ page image n502: "Markandeya spoke:" / "Yama, terrified ... falling prostrate before him spoke:—" / "Yama spoke:" / "O father, ..." (headings on their own lines; the print starts a new speech at "Yama spoke:" - split into its own verse if the build allows)
77:9|the adorable Dispeller, of darkness|the adorable Dispeller of darkness
77:9|"I am Tvashtri's daughter Safijna,|"I am Tvashtri's daughter Sanjna,
# ^ page image n502
77:10|Yis'va-kjit on being asked|Vis'va-krit on being asked
77:10|she had been Terily sent|she had been verily sent
77:10|beautiful in form.'" Pare down my splendour now" quoth the Sun also to Sanjna's father "Vis'va-karman, O brahman.|beautiful in form.' "Pare down my splendour now" quoth the Sun also to Sanjna's father Vis'va-karman, O brahman.
# ^ page image n503 (p.458)
# 78
78:2|become fruitful!)" Adoration|become fruitful!) "Adoration
# ^ page image n504 (p.459)
78:2|this universe, thou, art the adorable|this universe, thou art the adorable
78:2|drop from thy body I Since|drop from thy body! Since
# ^ page image n504 (it also has "thou are composed" - print, kept)
78:4|guarding her rear.' And|guarding her rear. And
78:5|The Avins were made|The As'vins were made
# ^ OCRs A^vins / AAvins (s' mark)
# 79
79:1|the Eudras, the Sadhyas|the Rudras, the Sadhyas
79:1|the Bhrigus, and the Arigirases|the Bhrigus, and the Angirases
79:1|the Sadhyas, the "V'asus, the|the Sadhyas, the Vasus, the
# ^ OCRs Vasus (stray mark)
79:4|and Dhj-ishta-sarmati,|and Dhrishta-s'armati,
# ^ OCRs Dhrishta-^armati / Dbrishta-Aarmati (^/A = s')
79:4|Dishta,! and Karusha, and Prnshadhrujll world renowned Vasu-mat:—these|Dishta, and Kurusha, and Prushadhru, world renowned Vasu-mat—these
# ^ page image n508 (p.463): "Dishta,‡ and Kurusha,§ and Prushadhru,|| world renowned Vasu-mat¶—these" (Pargiter's notes say Karusha / Prishadhra are better, but the print reads Kurusha, Prushadhru)
79:5|to thee, O brahman, When he hears|to thee, O brahman. When he hears
# ^ page image n508
# 80
80:1|Kraushtnki spoke!|Kraushtuki spoke:
# ^ page image n508
80:2|rishis of tha, period.|rishis of that period.
80:3|Tejas, Rasmi, Vakratu|Tejas, Ras'mi, Vakratu
# ^ OCRs Ra^mi / Raimi / Rasgmi (s' mark)
80:3|during Savarga Manu's period|during Savarna Manu's period
# ^ OCRs Savarpa / Savaina; Savarna (80:4)
# 81
81:12|issued forth, from his eyes|issued forth from his eyes
# ^ 5 OCRs no comma
81:12|from his couch, in the universal|from his couch in the universal
# ^ 5 OCRs no comma
# 82
82:2|bodies of Indra, For Davdsuram read Devdsuram, Tejas, and the other gods|bodies of Indra and the other gods
# ^ OCRs: page foot "from the bodies of Indra" + footnotes "* For Davasuram read Devasuram. † Tejas." + p.474 "and the other gods went forth" (footnotes taken into the text; 2 OCRs show a speck/comma after Indra)
82:3|bearer of' the how Pinaka|bearer of the bow Pinaka
# ^ dli.bengal OCR bow; h/b swap
82:3|spotless shield; "and the Ocean|spotless shield; and the Ocean
# ^ stray mark at the page head (OCR '"24' = verse number); 4 OCRs none
82:4|Ugra-darsana with many|Ugra-dars'ana with many
# ^ OCRs Ugra-dar^ana / Ugra-darSana / Ugra-dargana (s' mark)
82:5|weapons and arms at the Asuras bodies|weapons and arms at the Asuras' bodies
# ^ 3 OCRs Asuras'
# 83
83:1|horses killed, bis charioteer|horses killed, his charioteer
83:1|from out the sky, seeing that pike|from out the sky. Seeing that pike
# ^ 5 OCRs "sky. Seeing"
83:4|mountains fell in hundreds' from|mountains fell in hundreds from
83:5|buffalo shape when held" bound|buffalo shape when held bound
83:5|scymitar and shield, Then he|scymitar and shield. Then he
# ^ 3 OCRs full stop
83:5|her eyes gleamed ruddy, And the Asura|her eyes gleamed ruddy. And the Asura
# ^ 4 OCRs full stop
# 84
84:12|Thou studies with thy organs|Thou studiest with thy organs
# ^ 4 OCRs studiest (+ footnote mark)
84:22|being swayed by anger. The Asura|being swayed by anger, The Asura
# ^ 4 OCRs comma (the capital is the start of a verse line)
84:28|theirs are riches. Theirs are glories|theirs are riches, Theirs are glories
# ^ 5 OCRs comma
84:29|daily performs. And gains|daily performs, And gains
# ^ 4 OCRs comma
84:33|benefits to all By these|benefits to all? By these
# ^ 2 OCRs "all?"
# 85
85:3|is auspicious reverence perpetually|is auspicious reverence perpetually!
# ^ 5 OCRs "perpetually !"
85:9|Good-Fortune of kings. To thee|Good-Fortune of kings, To thee
# ^ 4 OCRs comma (verse-line capital)
85:41|in song as Kaushikif among|in song as Kaushiki among
# ^ footnote mark
85:42|spake out unto S'umbha; "What|spake out unto S'umbha;—"What
# ^ 3 OCRs ";—"
85:42|and also the horse TJccaihsravas.|and also the horse Uccaih-s'ravas.
# ^ "Uccaih-|sravas" at a line end (one OCR "^ravas" = s'); hyphen as in 85:44 Uccaih-sravasa
85:44|S'umbha; lord of the Daityas|S'umbha, lord of the Daityas
85:44|power; and are the finest elephants|power; and so are the finest elephants
# ^ 5 OCRs "and so are" (main OCR "and 80 are")
85:47|how shalt thou a woman, venture|how shalt thou, a woman, venture
# ^ the-markandeya OCR
85:47|let it not he that thou|let it not be that thou
85:48|What can! do,|What can I do,
# 86
86:1|The Rishi spoke:|The rishi spoke:
86:1|commanded Dhumra-locana, a chieftain|commanded Dhumra-loc'ana, a chieftain
86:1|"Ho! Dhumra-locana, haste|"Ho! Dhumra-loc'ana, haste
86:2|the Daitya Dhumra-locana went|the Daitya Dhumra-loc'ana went
86:4|the Asura Dhumra-locana rushed|the Asura Dhumra-loc'ana rushed
86:5|that Asura Dhumra-locana was slain|that Asura Dhumra-loc'ana was slain
# ^ OCRs Dhumra-lo(?ana / Dhumra-lodana / Dhumra-loéana (the c' mark); the canto title already has Dhumra-loc'ana
86:2|who wilt he unnerved|who wilt be unnerved
86:5|"Ho, C C'anda! Ho, Munda!|"Ho, C'anda! Ho, Munda!
# 87
87:2|elephants with one band she flung|elephants with one hand she flung
# ^ 2 OCRs hand
87:3|Thereat Kdli, who was|Thereat Kali, who was
# 88
88:4|there came forth C andika's Energy|there came forth C'andika's Energy
88:4|exceedingly fierce, howling-like a hundred|exceedingly fierce, howling like a hundred
# ^ the hyphen is the margin verse number 23 (OCRs "howling23 like")
88:5|with her skull topped staff|with her skull-topped staff
# ^ "skull-|topped" at a line end; skull-topped staff in 87:2 and 88:5 OCRs elsewhere
88:6|then struck Rakta-vija ja with her|then struck Rakta-vija with her
# ^ 4 OCRs
# 89
89:2|shower of arrows fell on her.|shower of arrows on her.
# ^ "fell" is the margin verse number (OCRs "arrows fe on her" / "arrows 8 on her"; the-markandeya "arrows on her")
89:5|S'iva-dutit uttered|S'iva-duti uttered
# ^ footnote mark
89:8|from the snout of Vardha's Energy|from the snout of Varaha's Energy
89:8|some Danavas were out to pieces|some Danavas were cut to pieces
# 90
90:5|among the Siddhas and munis after carrying|among the Siddhas and munis; after carrying
# ^ 3 OCRs semicolon
# 91
91:7|universe is filled. O thou inviolable|universe is filled, O thou inviolable
# ^ the-markandeya OCR comma
91:16|O Nardyani, reverence|O Narayani, reverence
91:16|yoked with swans. Who assumest the form of Brabmanijt O goddess|yoked with swans, Who assumest the form of Brahmani, O goddess
91:16|O thou who boldest a trident|O thou who holdest a trident
91:16|character of Mahes'vari O Narayani|character of Mahes'vari, O Narayani
# ^ page image n558-559 (pp.513-514)
91:17|in Kaumari'sf form|in Kaumari's form
91:18|O thou who boldest as thy finest|O thou who holdest as thy finest
91:18|O Nirayas'ii, reverence|O Narayani, reverence
# ^ page image n559
91:21|with a thousand eyes.|with a thousand eyes,
# ^ page image n559 (the line continues "And who tookest away Vritra's life-breath")
91:23|nature of S'iva-dutitf Slewest|nature of S'iva-duti Slewest
91:23|O Narayam, reverence|O Narayani, reverence
91:25|Nourishment, svadha, Immoveable|Nourishment, Svadha, Immoveable
# ^ 5 OCRs Svadha
91:27|O Ndrayani, reverence|O Narayani, reverence
91:27|Wife of Babhru. Dark One|Wife of Babhru, Dark One
# ^ 5 OCRs comma
91:27|the nature of all. Queen of all|the nature of all, Queen of all
# ^ 5 OCRs comma
91:29|exceedingly sharp. Destroying|exceedingly sharp, Destroying
# ^ 5 OCRs comma
91:30|Thy hell, that fills|Thy bell, that fills
# ^ 2 OCRs bell
91:30|Even us like, children|Even us like children
# ^ the-markandeya OCR (comma a speck)
91:31|fat of the Asnras|fat of the Asuras
91:47|on the earth, Then because|on the earth. Then because
91:48|then as Sakambhari;|then as S'akambhari;
# ^ OCRs S^akambhari (s' mark)
91:50|a bee-like form, the form, of innumerable|a bee-like form, the form of innumerable
91:50|welfare of the-three worlds|welfare of the three worlds
# 92  (page images n564-n567, pp.519-522)
92:1|At the offering of the bali, and during-worship|At the offering of the bali, and during worship
92:1|bestow a splendid mind.;; He who|bestow a splendid mind. He who
92:1|or on a, lonesome-road, or. who|or on a lonesome road, or who
92:1|command of an enraged King, or who-is sentenced|command of an enraged king, or who is sentenced
92:1|who stands in a ship-in the wide sea|who stands in a ship in the wide sea
92:1|battle with, weapons-falling upon him|battle with weapons falling upon him
92:1|such a man'- on. calling|such a man on calling
92:1|enemies, from-a distance indeed|enemies, from a distance indeed
92:1|who calls to-mind' this-story of my exploits|who calls to mind this story of my exploits
92:2|Having, spoken thus|Having spoken thus
92:2|their own-dominions as-before|their own dominions as before
92:3|Daityas—when-s'ums'fehar that most fierce|Daityas—when S'umbha, that most fierce
92:3|who was'peerless in|who was peerless in
92:3|Nis'umbha also-great in valour|Nis'umbha also great in valour
92:4|Thus-that adorable goddess, although, everlasting|Thus that adorable goddess, although everlasting
92:4|again and again accomplishes; the safeguarding of the world) O king; By her|again and again, accomplishes the safeguarding of the world, O king. By her
92:4|She indeed" is Maha-mdrr at|She indeed is Maha-mari at
92:4|becomes the goddess of Fortune unto|becomes the goddess of Ill Fortune unto
# ^ page image n567 (p.522): "the goddess of Ill Fortune* unto their destruction" (* A-lakshmi) - "Ill" was missing
`;
// END MP_VOTE

// BEGIN MP_READ
// The proofreaders' corrections from reading every canto against the page images (n<leaf>) and the other OCRs, and
// Pargiter's own "Additions and Corrections" (pp. xxxiii-xxxiv, scan leaves n40-n42) as part of the text. Same format
// as HAND, applied last (after the tidy pass), in the published verse numbering. Cantos 47-92 are at the end of MP_VOTE.
const MP_READ = String.raw`
# ===== Reader A (cantos 1-46), current numbering =====
# read-A: reader A, cantos 1-46. Rows made against the current JSON (post-tidy). Comment line precedes each row.
# Ghritac'i: 196011 OCR "Ghritac'i", 188841 "Ghritael"; main OCR misread
1:10|Grhritac'i|Ghritac'i
# quote marks placed off: all OCRs "nor you!' The lord Indra ... said, 'Let"
1:11|nor you! 'The lord Indra seeing their agitation said,' Let|nor you!' The lord Indra seeing their agitation said, 'Let
# line-break hyphen (233392 shows "perturb- ing" at line end)
1:13|perturb-ing|perturbing
# stray apostrophe; five OCRs "is seated,"
1:14|is seated',|is seated,
# 196011/117478 "Supar^va"/"Suparéva"; main OCR misread l for s'
2:1|Suparlva|Suparsva
# stray semicolon; 117478 + the-mp "follower"
2:2|follow;er|follower
# stray comma; all other OCRs "thus speaking"
2:4|thus, speaking|thus speaking
# opening parenthesis lost (OCRs "{namely"/"(namely Vapu"); close paren already at "curse)"
2:9|Tarkshi, namely Vapu|Tarkshi, (namely Vapu
# stray stop; all OCRs "arrow, black"
2:10|arrow,.black|arrow, black
# stray colon; other OCRs "cutting into the surface"
2:10|cutting into: the|cutting into the
# 188841/117478/bengal "O best of dvijas"
2:11|Obest of dvijas|O best of dvijas
# stray "(" only in main OCR; 233392/196011/188841 "himself, the regent"
2:12|himself, (the regent|himself, the regent
# lost semicolon; all other OCRs "matters; he who"
2:13|in all matters he who|in all matters; he who
# lost comma; bengal/233392/188841/196011/117478 "from us, the good"
2:13|from us the good|from us, the good
# lost comma; other OCRs "Indra, Yama"
2:14|to Indra Yama,|to Indra, Yama,
# 196011/the-mp "Vidhatri" (and Vidhatri elsewhere in the book)
2:14|Vidhatyi|Vidhatri
# stray apostrophe; all other OCRs "on the ground, lost"
3:6|on the ground,' lost|on the ground, lost
# lost comma; bengal/233392/188841/196011/117478 "conscious, pressed"
3:6|conscious pressed|conscious, pressed
# stray apostrophe; other OCRs "help to thee;"
3:6|help to thee';|help to thee;
# "&" for "a" (OCR)
3:6|with & mind|with a mind
# "enemy, Passion," in bengal/196011/117478/the-mp
3:17|That very enemy. Passion,|That very enemy, Passion,
# missing space ("organs. He" in all OCRs)
3:17|organs.He|organs. He
# quote spaced off its word (nested quote '"'O ...')
3:6|"' O exalted dvija|"'O exalted dvija
# quote spaced off its word
3:8|"' Thy childhood|"'Thy childhood
# quote spaced off its word
3:11|"' Of me has|"'Of me has
# quote spaced off its word
3:18|"' What I have uttered|"'What I have uttered
# lost comma; all other OCRs "deer and birds, among"
4:5|deer and birds among|deer and birds, among
# lost commas; all other OCRs "creepers, shrubs, reeds"
4:5|creepers shrubs reeds|creepers, shrubs, reeds
# stray comma; all other OCRs "His fourth form abides"
4:10|His fourth form, abides|His fourth form abides
# page image n67: "the prajapati Tvashtri enraged," (the colon is a margin speck); 188841 agrees
5:2|Tvashtri: enraged|Tvashtri enraged
# page image n67: "Then the Earth, afflicted" (capital E, personified)
5:5|Then the earth, afflicted|Then the Earth, afflicted
# quote misplaced: all OCRs 'multiply their bodies. "Thus the fact' (new paragraph opens a quote)
5:6|multiply their bodies." Thus|multiply their bodies. "Thus
# u read as n; Duryodhana
6:1|king Dnryodhana|king Duryodhana
# d for a; all other OCRs "Dvaravati"
6:2|Dvdravati|Dvaravati
# "(Kimin,t" is OCR of "cumin,+" (all five other OCRs "cumin"); "!" is a footnote mark
6:2|little bel trees, (Kimin, pomegranates,! citrons|little bel trees, cumin, pomegranates, citrons
# "If" is a footnote mark (the-mp OCR has none)
6:2|marking-nut trees, If emblic|marking-nut trees, emblic
# line-break hyphen ("ta-* / malas" across the page)
6:2|and ta-malas,|and tamalas,
# all OCRs "chakors" (English spelling, not c' )
6:2|inhabited by cakors|inhabited by chakors
# stray comma; bengal/233392/196011/the-mp "thronged with kadamba geese"
6:2|thronged with, kadamba|thronged with kadamba
# u read as ii; 233392/188841 "Suta"
6:3|smote Siita|smote Suta
# quote spaced the wrong side: all OCRs 'called out "fear not!'
7:2|called out" fear not!|called out "fear not!
# all other OCRs "peepul tree.* When" (footnote mark)
7:4|peepul tree, When|peepul tree. When
# speaker line lost its "spoke." (all OCRs "The birds spoke.")
7:8|The birds |The birds spoke.
# stray apostrophe; all other OCRs "city, good fortune"
7:8|kingdom, city,' good|kingdom, city, good
# no opening quote in print (bengal/233392/188841/196011/117478 "30 With gladdened")
7:12|"With gladdened mind|With gladdened mind
# ii for u
7:16|Raja-siiya|Raja-suya
7:18|in the Raja-siiya sacrifice|in the Raja-suya sacrifice
7:18|for the Raja-siiya sacrifice|for the Raja-suya sacrifice
# "The birds spoke." is the speaker line of the next paragraph (all OCRs: 'enemies!" The birds spoke. 45 Permitted'); moved to head 7:23
7:22|enemies!", The birds spoke.|enemies!"
7:23|*|The birds spoke.\nPermitted to go, the king departed; his queen, who was unused to walk afoot, followed him. Seeing that most noble king departing from the city with his wife and son, the citizens raised a cry and followed the king, exclaiming "Alas, O master! why leavest thou us, who are afflicted with continual sufferings? Thou, O king, art devoted to righteousness, and thou art the benefactor of the citizens. Lead us also, O Rajarshi! if thou regardest righteousness. Stay a moment, O king of monarchs! Our eyes as bees drink thy lotus-like mouth. When again shall we behold thee, who, when thou goest forth, art preceded and followed by kings? Here is thy wife, holding her young son in her hand, following thee, before whom, when thou goest forth, go thy servants seated on elephants! Here goes to-day walking afoot the king of monarchs, Haris'-c'andra! Alas, O king, what will thy very youthful, beautiful-browed, soft-skinned, fine-nosed face become, when injured by the dust on the road? Stay, stay, O best of kings, observe thy own duty. Mildness is a very noble virtue, especially among kshatriyas; what need have we of wife, what need of children, or of wealth, or of grain, O master? Abandoning all this, we have become mere shadows of thee. Alas master! alas Maharaja! alas, O lord! why dost thou abandon us? Where thou art, there indeed will we be. That is joy, where thou indeed art. That is our city where thou art. That is Svarga where thou, our king, art."
# speaker line lost "spoke." and "Ye" misread "Te" (233392/188841/the-mp "Jaimini spoke. Ye have declared")
8:1|Jaimini |Jaimini spoke.
8:1|Te have declared|Ye have declared
# lost colon; five OCRs "I will come again: unless"
8:5|come again unless|come again: unless
# dash lost before the quote; bengal/188841/196011/the-mp 'grieved:—"Dire'
8:10|grieved:"Dire|grieved:—"Dire
# comma not stop; bengal/233392/188841/196011 "suggest this, O sweet-smiler."
8:10|suggest this. O sweet-smiler|suggest this, O sweet-smiler
# lost commas; all other OCRs "thus, she, beautiful-hipped,"
8:11|soliloquised thus she beautiful-hipped|soliloquised thus, she, beautiful-hipped
# stray hyphen; page image n86 "give me the fee I desire"
8:12|give me the-fee|give me the fee
# page image n86/n87: "inhuman, / either ... more wicked than that. I, who will not"
8:14|inhuman either a very|inhuman, either a very
8:14|wicked than that I, who|wicked than that. I, who
# accent read as d
8:18|Dharma-s'dstras|Dharma-s'astras
# all other OCRs "delivered that money to him. Considering"
8:20|money to him, Considering|money to him. Considering
# stray comma; all other OCRs "talking much and often"
8:24|talking, much and often|talking much and often
# lost comma; all other OCRs "loved kindred, to his town"
8:35|loved kindred to his town|loved kindred, to his town
# stray comma; all other OCRs "garments from dead bodies at"
8:37|garments from, dead bodies|garments from dead bodies
# u read as ti
8:38|Bhtitas|Bhutas
# dash misread; all other OCRs "age,—of"
8:38|close of the age,-of|close of the age,—of
# stray colon; other OCRs "cloth made of old rags"
8:39|cloth made: of old|cloth made of old
# lost semicolon; all other OCRs "garlands therefrom; he sleeps"
8:39|garlands therefrom he sleeps|garlands therefrom; he sleeps
# quote spaced wrong side: 'frequently exclaiming "ah! alas!"'
8:39|exclaiming" ah! alas!"|exclaiming "ah! alas!"
# lost semicolon; all other OCRs "and to blaze; in another place"
8:40|to blaze in another place|to blaze; in another place
# h for b; 188841/the-mp "there born among"
8:40|there horn among|there born among
# lost comma; all other OCRs "all-comprising, pure, ancient"
8:42|pure ancient|pure, ancient
# quote spaced wrong side: 'thinking "here will be'
8:46|thinking" here will be|thinking "here will be
# m for rn; bengal/196011/the-mp "Born of my body"
8:49|Bom of my body|Born of my body
# bengal/233392/188841/the-mp "resources and wealth, Fate as"
8:49|resources and wealth. Fate|resources and wealth, Fate
# capital V a misread; all other OCRs "sorrowful voice"
8:52|sorrowful Voice|sorrowful voice
# n for u; 196011/117478/the-mp "Maha-raurava and Raurava"
8:55|Ranrava|Raurava
# line-break hyphen + e/c: all OCRs "per-/fect health"
8:62|per-feet health|perfect health
# capital in print: five OCRs "regained his own Fortune"
8:62|regained his own fortune|regained his own Fortune
# capital S a misread; all other OCRs "whatever sacrifices"
8:69|whatever Sacrifices|whatever sacrifices
# stray hyphen
8:70|G-adhi's son|Gadhi's son
# t for h; bengal/188841/the-mp "Rohitasya"
8:70|Rotitasya|Rohitasya
# lost stop; 117478/the-mp "grew in gladness. The king"
8:70|grew in gladness The king|grew in gladness. The king
# doubled dash; all other OCRs "women—equal"
8:67|women—-equal|women—equal
# empty speaker-only paragraph: join it to its speech (9:4) with a line break
9:3|*|The birds spoke.\nHearing the curse, the glorious Vis'vamitra likewise, Kus'ika's descendant, inflicted the counter-curse, "Do thou also become a maina." Both those most illustrious sages were transformed into birds through their mutual curses, the glorious Vas'ishtha and Vis'vamitra, Kus'ika's descendant.
9:4|*|
# lost comma; all other OCRs "of the mountains, others by the waters"
9:5|of the mountains others by|of the mountains, others by
# lost comma; all other OCRs "thrown into confusion, people exclaiming"
9:5|thrown into confusion people|thrown into confusion, people
# stray quote; all other OCRs "How, again, when it has issued"
10:1|How, again," when|How, again, when
# "Mdras" = s'udras (233392 "^ddras", 196011 "^udras"; s'udras elsewhere in the text, e.g. 10:18)
10:4|and even Mdras;|and even s'udras;
# all other OCRs "the knowledge of the gurus"
10:4|knowledge of the guru's|knowledge of the gurus
# stray quote; all other OCRs "a strong vital air"
10:11|strong "vital air|strong vital air
# stray stop; all other OCRs "his sight fails; next"
10:13|sight fails.;|sight fails;
# "ku&" = kus'a (bengal "ku3a", 196011 "kusa")
10:14|ku& grass|kus'a grass
# stray quote; all other OCRs 'how the foetus begins."'
10:20|the foetus" begins."|the foetus begins."
# stray apostrophe; all other OCRs "a speck—of a globule"
11:1|a speck'—of|a speck—of
# stray quote; all other OCRs "lambent on the ground. When they wend"
12:6|lambent on the ground." When|lambent on the ground. When
# stray hyphen; all other OCRs "blood pouring down from sinners"
13:1|blood pouring-down|blood pouring down
# quote spaced wrong side: 'came saying "come hither!"'
13:2|saying" come hither!"|saying "come hither!"
# comma not stop; bengal/233392/188841/196011/117478 "incurred, Sir! a"
14:2|hast incurred. Sir!|hast incurred, Sir!
# stray hyphen; all other OCRs "and between wife and husband"
14:10|and-between wife|and between wife
# stray hyphen; all other OCRs "Moreover whatever men"
14:21|Moreover-whatever|Moreover whatever
# opening quote before "mouse" (footnoted word) lost; all OCRs 'in the "mouse."'
14:33|servants in the mouse."|servants in the "mouse."
# stray comma (",82") before the next paragraph's quote; all other OCRs 'mountain. "Those men' (print starts a new paragraph here; left in one verse)
14:37|summit of a mountain., "Those|summit of a mountain. "Those
# 'I "' is the verse number 1 + opening quote; all other OCRs '"For accepting'
15:1|I" for accepting|"For accepting
# h for b; 117478/the-mp "born a rat"
15:16|he is horn a rat|he is born a rat
# stray hyphen
15:16|a-nd when a silk|and when a silk
# speaker name misread (Anasuya, as at 16:13/15/17/24)
16:19|Anasdy spoke.|Anasuya spoke.
16:21|Anasdy spoke.|Anasuya spoke.
# capital S a misread; bengal "Thou hast succeeded"
16:21|Thou hast Succeeded|Thou hast succeeded
# quote spaced off its word
16:25|" Be it so,"|"Be it so,"
# 188841/196011 "from his own body. Dattatreya was he called"
17:2|own body, Dattatreya was he called|own body. Dattatreya was he called
# lost comma; bengal/233392/188841/196011/117478 "seven days afterwards, being"
17:2|seven days afterwards being|seven days afterwards, being
# stray l; c'andalas
17:4|c'andlalas|c'andalas
# h for b; bengal/the-mp "should we all be"
18:14|should we all he|should we all be
# capital S a misread; all other OCRs "smiling spoke"
18:15|smiling Spoke|smiling spoke
# inner speech opened with a single quote; 196011/the-mp "destroy?'"
18:16|bestow or destroy?"|bestow or destroy?'
# stray comma; all other OCRs "she grants offspring"
18:17|she grants, offspring|she grants offspring
# "A^vatara" = As'vatara (bengal/233392/196011 "A4vatara", 188841 "Asvatara"); the Naga king named so elsewhere
20:2|the sons of Avatara|the sons of As'vatara
# w for u
20:5|Owr mind|Our mind
# stray hyphen (G- a misread of the italic/accented G)
21:2|G-alava's pleasant|Galava's pleasant
21:9|G-alava's hermitage|Galava's hermitage
# stray quote; all other OCRs "half-moon. Wounded by"
21:3|half-moon." Wounded|half-moon. Wounded
# stray quote; all other OCRs "like the blue water-lily"
21:5|like the "blue water-lily|like the blue water-lily
# lost comma; bengal/233392/188841/196011/the-mp "the happy man, fortitude"
21:11|the happy man fortitude|the happy man, fortitude
# quote spaced off its word
21:12|"' I am ready to comply|"'I am ready to comply
# hyphen lost; all OCRs "Patala-ketu's" (as everywhere else)
22:2|Patalaketu's|Patala-ketu's
# lost "!" (main OCR "prince 1 I")
22:2|O royal prince I accost|O royal prince! I accost
# stray apostrophe; all other OCRs "Hence give me"
22:2|Hence 'give me|Hence give me
# comma not stop; bengal/233392/188841/the-mp "command, Sir! until"
22:2|command. Sir! until|command, Sir! until
# B for D; the-mp "the wicked Daitya"
22:4|wicked Baitya|wicked Daitya
# stray comma; 233392/196011 "harsh-minded that I am!"
23:3|that I am,!|that I am!
# "ally" = "any" (bengal "any woman"; main OCR split "-ally")
23:6|love ally woman|love any woman
# h for b; bengal/the-mp "whatever there be"
23:11|whatever there he,|whatever there be,
# line-break hyphen + stray stop: all OCRs "Kam-/bala"
23:15|also Kam. Bala shalt|also Kambala shalt
# A^vatara = As'vatara (as 23:9, 23:11 etc.)
23:17|Thereon Avatara with|Thereon As'vatara with
# capital in print: bengal/117478/the-mp "the mother of Yoga"
23:17|the mother of yoga;|the mother of Yoga;
# speech opened with a double quote; bengal/117478 'O S'iva."'
23:17|house, O S'iva.'|house, O S'iva."
# page image n180: "Asvatara by name, ... heaven-dwellers." (stop; a new paragraph begins "Then the king's son")
23:23|Naga king, Avatara by name|Naga king, As'vatara by name
23:23|heaven-dwellers, Then|heaven-dwellers. Then
# S' lost (the errata to p. 136 l. 12 itself say "for atru-jit's read S'atru-jit's")
23:26|And atru-jit's son|And S'atru-jit's son
# lost semicolon; 233392/117478/the-mp "art divine; that the dust"
24:5|art divine that the dust|art divine; that the dust
# h for b; 117478/the-mp "music there be"
24:5|music there he—|music there be—
# speaker name misread
25:1|Jacla spoke.|Jada spoke.
# lost comma; bengal/233392/188841/117478/the-mp "delights of love, enjoyed"
25:2|delights of love enjoyed|delights of love, enjoyed
# comma not semicolon; bengal/233392/188841/196011/the-mp "trained up that son, as he grew"
26:1|trained up that son; as he grew|trained up that son, as he grew
# li for u; bengal "the Sudra", 117478 "the Sidra"
28:3|duty of the S'lidra|duty of the S'udra
# h for b; 117478/the-mp "He should be diligent"
28:5|He should he diligent|He should be diligent
# stray stop; all other OCRs "his affection; and"
28:5|his affection.; and|his affection; and
# stray comma; all other OCRs "withdrawn from everything else"
28:5|withdrawn from, everything|withdrawn from everything
# b for h; the-mp "griha-stha"
29:2|upon the griha-stba|upon the griha-stha
# "svs'ha" = svaha (188841 "svaha", others "sv4ha")
29:3|the word svs'ha|the word svaha
# h for b; bengal/196011/the-mp "declared to be one"
29:5|declared to he one|declared to be one
# lost semicolon; all other OCRs "a guest; he should be honoured"
29:6|indigent, a guest he should|indigent, a guest; he should
# stray stop + quotes, "inan" for "man"; all other OCRs "back with broken hopes, and taking that man's merit, goes off. Moreover"
29:6|with. 'broken hopes, and taking that inan's merit, goes off.' Moreover|with broken hopes, and taking that man's merit, goes off. Moreover
# stray quote (from footnote mark); all other OCRs "adequate substance. Whatever"
29:8|adequate substance." Whatever|adequate substance. Whatever
# stray comma; all other OCRs "weight is placed on the shoulder"
29:9|weight is placed, on|weight is placed on
# stray hyphen-dash; all other OCRs "griha-stha period—"
29:10|griha-stha - period|griha-stha period
# stray hyphen; all OCRs "and guests, relatives likewise, and female relations, and, gurus also"
29:10|guests, -relatives likewise, and female relations and gurus|guests, relatives likewise, and female relations, and, gurus
# capital D a misread; all other OCRs "for both dogs and low caste men"
29:10|for both Dogs|for both dogs
# stray hyphen; all other OCRs "scatter according to the precept"
29:10|scatter-according|scatter according
# h for b; bengal/the-mp "that must be without"
30:4|that must he without|that must be without
# accent read as d; c'andalas (the "wha" before it is the print's own: four OCRs "wha")
31:5|c'anddlas|c'andalas
# quote spaced wrong side: all OCRs "begun with 'madhu,'"
31:10|begun with" madhu,'|begun with 'madhu,'
# rn read as m; the-mp/233392 "tri-suparna" (and the index "Tri-suparna hymns, 160")
31:10|'tri-supama'|'tri-suparna'
# quote misplaced: all OCRs '(O brahmans.) "The celebrant'
31:11|(O brahmans.)" The celebrant|(O brahmans.) "The celebrant
# "^ad-dha" = s'raddha (188841 "srad-dha", bengal "ArAd-dha"; line-break hyphen)
31:12|offered the ad-dha and|offered the s'raddha and
# stray hyphen; other OCRs "With his mind controlled"
31:13|"With-his mind|"With his mind
# accent read as d; 188841/the-mp "kala"
32:12|the vegetable kdla|the vegetable kala
# capital in print: main/bengal/188841/117478/the-mp "the Voluntary S'raddhas"
32:15|the Voluntary s'raddhas|the Voluntary S'raddhas
# accented u read "ii"; bengal "Mu/a", others "Mula"/"Mila"
33:2|when she is Miila|when she is Mula
# lost stop; the-mp "the periodic.* I wish"
34:2|and the periodic I wish|and the periodic. I wish
# comma not stop; 233392/196011/the-mp "Thus, my son, Wealth ought"
34:5|Thus, my son. Wealth|Thus, my son, Wealth
# comma not stop (twice); bengal/188841/196011/117478/the-mp "the third, Love,"
34:5|so also the third. Love, yields|so also the third, Love, yields
34:5|And the third. Love, is|And the third, Love, is
# stray apostrophe; all other OCRs "a brahman, fire,"
34:20|a brahman,' fire|a brahman, fire
# stop not comma; bengal/233392/188841 'sunrise and sunset. "Not when'
34:44|sunrise and sunset, "Not when|sunrise and sunset. "Not when
# stop not semicolon; bengal/233392/188841 "everybody. And one who"
34:50|by everybody; And one|by everybody. And one
# lost comma; all other OCRs "magnanimous men, a guru"
34:54|magnanimous men a guru|magnanimous men, a guru
# accent read as d; 188841/the-mp "Svadha"
34:59|'Svadhd, reverence!'|'Svadha, reverence!'
# comma is a speck; bengal/233392/196011 "'O Yakshma,"
34:59|'O, Yakshma,|'O Yakshma,
# stray marks; bengal/233392/the-mp "rinsing out the mouth, viz., a line"
34:60|out the;mouth, viz.,. a line|out the mouth, viz., a line
# capital O a misread; bengal "portion of the hand"
34:60|portion Of the hand|portion of the hand
# page image n222: italic "One should be clad" (OCR read italic b as h)
34:56|One should he clad|One should be clad
# stray opening quote; all other OCRs "smell. Water is pure"
35:6|"Water is pure|Water is pure
# stray comma; all other OCRs "and after matters of bathing"
35:7|and after, matters|and after matters
# page image n228: italic "a dry human bone"
35:9|dry human hone|dry human bone
# quote spaced off its word
36:3|" When intolerable|"When intolerable
# stray hyphen; all other OCRs "come to me with affection" ("gived" and "fear on" are the print's own)
37:4|come to me-with|come to me with
# lost colon; bengal/the-mp "and of organs: neither must I"
38:5|and of organs neither|and of organs: neither
# stop not comma; bengal/196011/the-mp "identity with Brahma. First indeed"
39:2|identity with Brahma, First|identity with Brahma. First
# footnote words ("* Prapti. + Prasada.") caught in the text at the page foot; the sentence runs on into 39:7 "and filling out his body" (next page)
39:6|internally, Prapti. Prasdcla.|internally,
# stray apostrophe; all other OCRs "the qualities of Nature"
39:7|the qualities' of Nature|the qualities of Nature
39:7|^|
# quote spaced the wrong side; bengal/188841 "'Pranayama' or restraining"
39:9|'Pranayama 'or|'Pranayama' or
# m for rn; bengal/196011 "utterly burn out"
39:13|utterly bum out|utterly burn out
# "[" is a footnote mark (the-mp "custom {]/—that")
40:4|good custom [—that|good custom—that
# n for u; 233392/the-mp "religious meditation"
40:4|their religions meditation|their religious meditation
# stray dash; bengal/233392/188841/196011 "gods or Asuras, or of"
40:5|Asuras, - or of|Asuras, or of
# footnote mark read as apostrophe
40:6|indicatory marks' of|indicatory marks of
# lost semicolon; all other OCRs "through cloth; he should use"
41:3|through cloth he should|through cloth; he should
# stray quote; all other OCRs "ascetic. Who, O king"
41:7|"Who, O king, is agreeable|Who, O king, is agreeable
# "!" is the verse number 3 misread; other OCRs "the universe 3 composes"
42:1|the universe! composes|the universe composes
# "!" is the verse number 4 misread; other OCRs "4 A and U and M"
42:2|! A and U and M|A and U and M
# stray hyphen; all other OCRs "by means of imperfect"
42:6|by-means of|by means of
# page image n258: "hast thou secured, Sir?"
44:2|thou secured. Sir?|thou secured, Sir?
# lost "?"; 233392/188841/196011 "most excellent brahmans? And how came"
45:2|most excellent brahmans And how|most excellent brahmans? And how
# stray comma; bengal/233392/196011/the-mp "to the calm and wise Kraushtuki"
45:3|the calm, and wise|the calm and wise
# doubled dash; other OCRs "established—having"
45:5|established—-having|established—having
# "tt" is the footnote mark (dagger-dagger); 188841/the-mp "the Evolving++ which"
45:7|the Evolvingtt which|the Evolving which
# h for b; bengal/196011/the-mp "known to be its"
45:11|known to he its|known to be its
# capital in print: main/bengal/233392/188841/the-mp "enclosed this Earth"
45:11|enclosed this earth;|enclosed this Earth;
# h for b; bengal/the-mp "were born the mountains"
45:14|were horn the mountains|were born the mountains
# comma not stop; bengal/188841/the-mp "is suspended, Nature and the Soul"
46:2|is suspended. Nature and|is suspended, Nature and
# stop not comma; all other OCRs "an inferior way. The Supreme God"
46:3|inferior way, The Supreme|inferior way. The Supreme
# lost stop; all other OCRs "closing twilights. This period"
46:9|closing twilights This period|closing twilights. This period
# ===== Pargiter's own "Additions and Corrections" (errata page, scan leaves n40-n41, pp. xxxiii-xxxiv) =====
# These are corrections printed in the 1904 book itself (author's errata). Each row cites page/line; I located the line
# on the page via the djvu.xml (line numbers match with the running head counted as line 0). Apply only if the edition
# should incorporate the author's errata. Not included: "Cantos VII, VIII & IX for Haris'-c'andra read Hariscandra"
# (a spelling-convention change for the whole name), p.113 "excedingly" (already "exceedingly" in the text), p.136
# "S'atru-jit's" (covered by the regular row 23:26 above), and pp. 29, 31, 102, 181, 197 (footnotes / canto summaries).
# ERRATUM p.2 l.23 "after sacred add customs"
1:4|authority for the sacred and maxims|authority for the sacred customs and maxims
# ERRATUM p.20 l.19 "for Sama read Saman"
4:9|the Ric' and Sama hymns|the Ric' and Saman hymns
# ERRATUM p.42 l.15 "for back read bark"
8:15|king's back-cloth dress|king's bark-cloth dress
# ERRATUM p.44 l.11 "for compassionate read passionate"
8:24|projecting teeth, compassionate,|projecting teeth, passionate,
# ERRATUM p.55 l.17 "for Brahman read the Prajapati" (l.13 "for Brahman read Brahman" is an accent change only)
8:58|This is Brahman, visible|This is the Prajapati, visible
# ERRATUM p.65 l.29 "for the read thee"
10:8|bringing the joy|bringing thee joy
# ERRATUM p.89 l.33 "for not therefore long read therefore; dele not" (my reading of the wording; unsure)
15:27|Go thou not therefore long.|Go thou therefore.
# ERRATUM p.93 l.15 "for etcetera read et cetera"
16:6|blood etcetera,|blood et cetera,
# ERRATUM p.109 l.1-3 "read instead ..."
19:13|And thus has been related the union between the high-souled Rajarshi Alarka, who was faithful to his father, and Dattatreya.|And the doctrine of religious devotion was indeed declared by Dattatreya to that high-souled royal rishi Alarka who was faithful to his father.
# ERRATUM p.118 l.5 "for him, the large-thighed hero, the chief of his race, read Tumburu, the spiritual preceptor of her family"
21:12|of him, the large-thighed hero, the chief of his race.|of Tumburu, the spiritual preceptor of her family.
# ERRATUM p.118 l.7 "for accepted her read arrived"
21:12|accepted her immediately|arrived immediately
# ERRATUM p.122 l.15 "dele funeral"
22:2|The funeral piles must be put up|The piles must be put up
# ERRATUM p.124 last line "for son and daughter read son's wife"
22:9|on his son and daughter:|on his son's wife:
# ERRATUM p.125 l.33 'after anxiety add "'
23:1|relieved of anxiety.|relieved of anxiety."
# ERRATUM p.133 l.30 'after inspirer add "'
23:20|the pride-inspirer? Thereupon|the pride-inspirer?" Thereupon
# ERRATUM p.143 l.14 "for religion read righteousness"
26:6|Learned in religion he|Learned in righteousness he
# ERRATUM p.159 l.34 "for begun read begin"
31:10|verses which begun with|verses which begin with
# ERRATUM p.174 l.14-15 "for carry read use" / "for are carrying read have used"
34:31|should not carry shoes, clothes, garlands &c. that others are carrying.|should not use shoes, clothes, garlands &c. that others have used.
# ERRATUM p.177 l.20 "read instead the wise man should bathe, keeping his clothes on; and so also after resorting to a place where bodies are burnt."
34:53|the wise man should resort to the place where bodies are burnt and should bathe, keeping his clothes on.|the wise man should bathe, keeping his clothes on; and so also after resorting to a place where bodies are burnt.
# ERRATUM p.179 l.34 "for guru read gurus"
34:61|towards guru and the gods|towards gurus and the gods
# ERRATUM p.182 l.3 "for screened by many read concealed within many things"
35:3|what is screened by many,|what is concealed within many things,
# ERRATUM p.201 l.7 "for Gandarvas read Gandharvas"
40:5|or of Gandarvas,|or of Gandharvas,
# ERRATUM p.239 l.8 "for is read are" (scan leaf n284 line 8: "resolve they produce offspring in pairs; alike is their birth")
49:4|alike is their birth|alike are their birth
# ===== Reader C (cantos 93-137) =====
# 93:2 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
93:2|on a eaud-bank|on a sand-bank
# 93:4 OCR h for b ('be'); other OCRs agree
93:4|to he wise, knowing 'what is mine,' and what I am, '—knowledge|to be wise, knowing 'what is mine,' and 'what I am,'—knowledge
# 93:5 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
93:5|the god "Vivasvat|the god Vivasvat
# 94:2 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
94:2|Pfithu-s'ravas, and.Arcish-mat|Prithu-s'ravas, and Arcish-mat
# 94:2 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
94:2|Vfihad-bhaya|Vrihad-bhaya
# 94:3 capital S is OCR
94:3|they indeed Shall be|they indeed shall be
# 94:6 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
94:6|the Menu's sons|the Manu's sons
# 94:6 the-markandeya 'Su-Sarmans' (ś)
94:6|the Su-larmans|the Su-s'armans
# 94:6 OCR h for b ('be'); other OCRs agree
94:6|shall he Divas-pati|shall be Divas-pati
# 95:2 Pitris (OCR y/j/f for r; other OCRs Pitris)
95:2|The Pityis spoke|The Pitris spoke
# 95:3 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
95:3|emanci- pation|emancipation
# 95:4 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
95:4|existence Pf Moreover|existence? Moreover
# 95:4 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
95:4|a tender: heart|a tender heart
# 95:7 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
95:7|aged; -who will|aged; who will
# 96:1 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
96:1|take-a wife|take a wife
# 96:1 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
96:1|origin of the World|origin of the world
# 96:1 dli 'Ruci'
96:1|the brahman Baci.|the brahman Ruc'i.
# 96:2 Pitris (OCR y/j/f for r; other OCRs Pitris)
96:2|to the Pitris those Pitfis indeed|to the Pitris; those Pitris indeed
# 96:4 Pitris (OCR y/j/f for r; other OCRs Pitris)
96:4|unto the Pityis, Whom the Siddhas|unto the Pitris, whom the Siddhas
# 96:4 other OCRs 'sraddhas' (cu misread)
96:4|offerings at the Siddhas in Svarga|offerings at the s'raddhas in Svarga
# 96:4 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
96:4|sublime pros-perily|sublime prosperity
# 96:4 Pitris (OCR y/j/f for r; other OCRs Pitris)
96:4|unto the Pitjis, who are always|unto the Pitris, who are always
# 96:4 Pitris (OCR y/j/f for r; other OCRs Pitris)
96:4|unto the Pityis, whom as being|unto the Pitris, whom as being
# 96:4 Pitris (OCR y/j/f for r; other OCRs Pitris)
96:4|unto the Pitjis, whom vais'yas|unto the Pitris, whom vais'yas
# 96:4 Pitris (OCR y/j/f for r; other OCRs Pitris)
96:4|unto the Pityis, whom as famed|unto the Pitris, whom as famed
# 96:4 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
96:4|the rising; sun|the rising sun
# 96:4 Pitris (OCR y/j/f for r; other OCRs Pitris)
96:4|delighted the Pitfis.|delighted the Pitris.
# 96:4 Pitris (OCR y/j/f for r; other OCRs Pitris)
96:4|Agni-shvatta Pitjis protect|Agni-shvatta Pitris protect
# 96:4 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
96:4|Bhuti-krit and Bhiiti are|Bhuti-krit and Bhuti are
# 96:4 Pitris (OCR y/j/f for r; other OCRs Pitris)
96:4|exist among the Pitjis.|exist among the Pitris.
# 96:4 the-markandeya 'Kalyata-kartri'
96:4|Kalyata-kartp|Kalyata-kartri
# 97:2 Pitris (OCR y/j/f for r; other OCRs Pitris)
97:2|classes of Pitfis moreover|classes of Pitris moreover
# 97:3 Pitris (OCR y/j/f for r; other OCRs Pitris)
97:3|those Pitfis issued|those Pitris issued
# 97:3 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
97:3|"Reverence-to thee!"|"Reverence to thee!"
# 97:3 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
97:3|"Choose thou-a boon."|"Choose thou a boon."
# 97:5 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
97:5|forthwith who-shall be|forthwith who shall be
# 97:5 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
97:5|prowess,. great of soul|prowess, great of soul
# 97:5 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
97:5|becoming" a Praja-pati|becoming a Praja-pati
# 97:5 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
97:5|shalt be-wise|shalt be wise
# 97:6 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
97:6|this hymn-in faith|this hymn in faith
# 97:6 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
97:6|with this-hymn.|with this hymn.
# 97:6 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
97:6|unaccompanied [by the proper|unaccompanied by the proper
# 97:6 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
97:6|because this, hymn is uttered|because this hymn is uttered
# 97:6 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
97:6|delight for-sixteen years|delight for sixteen years
# 98:3 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
98:3|told to thee, Increase|told to thee. Increase
# 99:4 footnote mark read as quote
99:4|religious knowledge,' who|religious knowledge, who
# 99:5 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
99:5|Bhliti spoke|Bhuti spoke
# 99:6 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
99:6|died out daring that|died out during that
# 99:8 footnote mark read as J
99:8|a fiery J cloud|a fiery cloud
# 99:9 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
99:9|createst the "waters|createst the waters
# 99:9 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
99:9|thou a lava; If thou existest|thou a lava; thou existest
# 99:10 split at page break 'Mano-|java' (footnote mark); Pargiter's Mano-java elsewhere
99:10|called Manojavd|called Mano-java
# 99:10 footnote mark read as f
99:10|Su-lohitaf accomplishes|Su-lohita accomplishes
# 99:10 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
99:10|Sa-dhlimra-varna|Sa-dhumra-varna
# 99:11 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
99:11|all the worlds Thou art|all the worlds. Thou art
# 99:11 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
99:11|every being,! unending|every being, unending
# 99:11 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
99:11|Both the san and moon|Both the sun and moon
# 100:3 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
100:3|to hear me O who bow|to hear me who bow
# 100:10 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
100:10|good qualities And whoever|good qualities. And whoever
# 102:1 Ric' (the-markandeya 'Rié' = Ric with accent), as at 105:4/106:15 Ric' hymns
102:1|came forth first the Rid hymns|came forth first the Ric' hymns
# 102:1 footnote mark read as f
102:1|Atharvanf then|Atharvan then
# 102:1 Ric' (the-markandeya 'Rié' = Ric with accent), as at 105:4/106:15 Ric' hymns
102:1|The Rid hymns have the quality|The Ric' hymns have the quality
# 102:2 Ric' (the-markandeya 'Rié' = Ric with accent), as at 105:4/106:15 Ric' hymns
102:2|The Rid hymns give warmth|The Ric' hymns give warmth
# 102:2 Ric' (the-markandeya 'Rié' = Ric with accent), as at 105:4/106:15 Ric' hymns
102:2|deposited in the Rid hymns|deposited in the Ric' hymns
# 102:3 Ric' (the-markandeya 'Rié' = Ric with accent), as at 105:4/106:15 Ric' hymns
102:3|composed of the Rid hymns|composed of the Ric' hymns
# 102:3 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
102:3|cause of creation, ( permanence|cause of creation, permanence
# 102:3 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
102:3|names of Brahtnd,|names of Brahma,
# 103:2 Ric' (the-markandeya 'Rié' = Ric with accent), as at 105:4/106:15 Ric' hymns
103:2|composed of the Rid hymns|composed of the Ric' hymns
# 104:4 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
104:4|and Rakshasas' combining|and Rakshasas combining
# 104:5 footnote mark read as t
104:5|well-fattenedt form|well-fattened form
# 104:5 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
104:5|verily dis-chargest|verily dischargest
# 104:17 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
104:17|Thou Greatest it|Thou createst it
# 105:1 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
105:1|enter thou into Brotherhood|enter thou into brotherhood
# 105:2 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
105:2|prostrate Aditi, brahman,|prostrate Aditi, O brahman,
# 106:6 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
106:6|threatened O'haya-Sanjna|threatened C'haya-Sanjna
# 106:12 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
106:12|answer to the Sun And he|answer to the Sun. And he
# 106:14 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
106:14|pare down his glory, While, the Sun,|pare down his glory. While the Sun,
# 106:15 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
106:15|pervadest the world!: Be victorious|pervadest the world! Be victorious
# 106:16 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
106:16|musical pipes drums|musical pipes, drums
# 106:17 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
106:17|diminished his glory, After hearing|diminished his glory. After hearing
# 108:2 OCR h for b ('be'); other OCRs agree
108:2|his thought's he beheld|his thoughts he beheld
# 108:2 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
108:2|best physicians,. namely|best physicians, namely
# 108:2 footnote mark read as f
108:2|the mare'sf mouth|the mare's mouth
# 108:5 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
108:5|fall to the earth '—so saying|fall to the earth'—so saying
# 108:7 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
108:7|The two Avins|The two As'vins
# 109:3 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
109:3|without Hindrance|without hindrance
# 109:4 other OCRs Vidtiratha/Viduratha
109:4|daughter of Viddratha|daughter of Viduratha
# 109:4 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
109:4|And the king-laughed|And the king laughed
# 109:6 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
109:6|who have "been tenderly cherished by thee, O king." We will|who have been tenderly cherished by thee, O king. We will
# 109:6 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
109:6|O great king, -wilt perform|O great king, wilt perform
# 109:7 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
109:7|a very "few days|a very few days
# 109:7 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
109:7|has become a' messenger from ignoble Death,' who is very sharp" in his actions|has become a messenger from ignoble Death, who is very sharp in his actions
# 109:7 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
109:7|abandon Worldly pleasures|abandon worldly pleasures
# 109:7 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
109:7|Markandeya spoke: 'Being desirous|Markandeya spoke: Being desirous
# 109:8 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
109:8|their heads' quivering|their heads quivering
# 109:9 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
109:9|for this king's life. Being all resolved|for this king's life.' Being all resolved
# 109:10 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
109:10|came near and Spoke thus|came near and spoke thus
# 109:11 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
109:11|gratified the Sun, brahman.|gratified the Sun, O brahman.
# 109:12 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
109:12|The brahmans spoke:.|The brahmans spoke:
# 109:12 dli/the-markandeya + index 'Svar-bhanu': Bhanu, Savitri, Pushan, Svar-bhanu
109:12|Bhaskara, Bhami, Savitp, Divakara, Ptislian and Aryaman, Syar-bhama;|Bhaskara, Bhanu, Savitri, Divakara, Pushan and Aryaman, Svar-bhanu;
# 109:12 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
109:12|final dissolution the lord of yogins|final dissolution; the lord of yogins
# 109:12 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
109:12|unrighteousness,' among|unrighteousness, among
# 109:13 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
109:13|'Markandeya spoke:|Markandeya spoke:
# 110:3 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
110:3|ten thousand-years, free|ten thousand years, free
# 110:4 page image n629 (p. 584): 'So be it'
110:4|"So he it!"|"So be it!"
# 110:6 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
110:6|O lady, -and why|O lady, and why
# 110:8 footnote mark read as j
110:8|from to-dayj and|from to-day and
# 110:9 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
110:9|The king'going|The king going
# 110:12 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
110:12|O best of munis The repetition|O best of munis. The repetition
# 111:4 OCR h for b ('be'); other OCRs agree
111:4|who should he more distinguished|who should be more distinguished
# 113:1 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
113:1|Karuslia's sons|Karusha's sons
# 113:2 footnote mark read as f
113:2|Now Dishta'sf son|Now Dishta's son
# 113:8 OCR h for b ('be'); other OCRs agree
113:8|let it he observed|let it be observed
# 113:8 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
113:8|will attach - to thee|will attach to thee
# 113:11 page image n641 (p. 596): 'wives'
113:11|these other Mwes fall not|these other wives fall not
# 114:4 OCR h for b ('be'); other OCRs agree
114:4|how can there he assent|how can there be assent
# 114:5 speaker line; print uses colon
114:5|Markandeya spoke -.|Markandeya spoke:
# 114:5 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
114:5|went to bis paternal|went to his paternal
# 114:8 speaker line; stray mark
114:8|Markandeya 'spoke:|Markandeya spoke:
# 114:8 dli 'Amra-vanit', the-markandeya 'Amra-vana'
114:8|the wood A'niravann, he to sport|the wood Amra-vana, he to sport
# 114:8 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
114:8|month of spring, O king.' Accompanied|month of spring, O king. Accompanied
# 114:10 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
114:10|from injury, Kshatriyas hold|from injury. Kshatriyas hold
# 116:2 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
116:2|in like "wise married|in like wise married
# 116:3 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
116:3|his wife wa-s Saunanda|his wife was Saunanda
# 116:5 all OCRs 'Sn-mati' (u read as n); Su-mati
116:5|Su-ni'ti and Sn-mati|Su-niti and Su-mati
# 116:6 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
116:6|spies as thine eyes, A king|spies as thine eyes. A king
# 116:6 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
116:6|wrought by him., O king|wrought by him, O king
# 116:6 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
116:6|know him. Sir?|know him, Sir?
# 116:6 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
116:6|destroys sacrifices and, fattens|destroys sacrifices and fattens
# 116:6 dli 'nor', the-markandeya 'nor'
116:6|the club, nm-the defect|the club, nor the defect
# 116:7 the-markandeya 'Thus I have' (cu 'r')
116:7|"Thus have declared|"Thus I have declared
# 116:8 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
116:8|that rishi, had spoken|that rishi had spoken
# 116:15 OCR e/c for o
116:15|woman's palm en it|woman's palm on it
# 117:2 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
117:2|Pramiu, who was great|Pramsu, who was great
# 117:4 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
117:4|celebrated for-his|celebrated for his
# 117:4 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
117:4|all people-continually|all people continually
# 117:4 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
117:4|free from affliction May|free from affliction! May
# 117:4 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
117:4|Desireye at all times|Desire ye at all times
# 117:5 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
117:5|Su-hotraby name|Su-hotra by name
# 117:6 OCR h for b ('be'); other OCRs agree
117:6|His mind will he more distant|His mind will be more distant
# 117:6 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
117:6|thou, art the worker|thou art the worker
# 117:11 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
117:11|employed them, in spells|employed them in spells
# 120:1 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
120:1|thus—'" Like unto Khaninetra|thus—"Like unto Khaninetra
# 120:5 OCR h for b ('be'); other OCRs agree
120:5|will that also he beneficial|will that also be beneficial
# 120:7 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
120:7|very great forest? 'On seeing|very great forest?' On seeing
# 120:7 page image n666 (p. 621): colon
120:7|the night earnestly when will|the night earnestly: when will
# 120:7 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
120:7|Named' The Sun-less are|Named 'The Sun-less' are
# 120:7 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
120:7|exalted stations,! O lord|exalted stations, O lord
# 120:9 OCR h for b ('be'); other OCRs agree
120:9|and will he of opposite|and will be of opposite
# 120:9 OCR h for b ('be'); other OCRs agree
120:9|certainly he in hell|certainly be in hell
# 121:4 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
121:4|called Karandhama He was|called Karandhama. He was
# 122:6 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
122:6|O heroes, -by reason of the destruction of your foes!, Let not|O heroes, by reason of the destruction of your foes! Let not
# 122:6 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
122:6|rely on your -. manhood|rely on your manhood
# 123:2 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
123:2|split his how,|split his bow,
# 124:1 the-markandeya 'banding'
124:1|who handing themselves|who banding themselves
# 124:1 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
124:1|captured him ainge-handed|captured him single-handed
# 124:1 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
124:1|he was subdued." i On hearing|he was subdued." On hearing
# 124:1 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
124:1|pass thereinto Away then|pass thereinto? Away then
# 124:1 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
124:1|weak-minded- ness!|weak-mindedness!
# 124:1 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
124:1|matters of im-s'ortance|matters of importance
# 124:2 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
124:2|this weak girl might he,|this weak girl might be,
# 124:2 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
124:2|I, who am, such,|I, who am such,
# 124:3 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
124:3|bestow perfume "on whomsoever|bestow perfume on whomsoever
# 124:4 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
124:4|many together yet they|many together, yet they
# 124:4 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
124:4|he has mani-Tested thereby|he has manifested thereby
# 124:4 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
124:4|mere beauty that. I have|mere beauty that I have
# 124:9 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
124:9|princes here.'"|princes here."
# 124:12 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
124:12|the gods, and, Aya and cruel|the gods, and Aya and cruel
# 125:2 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
125:2|depend on my, father|depend on my father
# 125:7 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
125:7|'What-want-ye P' penance|'What-want-ye?' penance
# 126:3 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
126:3|screaming, out pitifully|screaming out pitifully
# 126:11 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
126:11|in despair; There I wished|in despair. There I wished
# 127:4 speaker line; stray mark
127:4|Markandeya spoke'.|Markandeya spoke:
# 127:5 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
127:5|cursed her then,' saying|cursed her then, saying
# 127:5 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
127:5|O brahman, rishi."|O brahman rishi."
# 127:6 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
127:6|Tumburn offered|Tumburu offered
# 127:7 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
127:7|together with, him there|together with him there
# 127:8 OCR h for b ('be'); other OCRs agree
127:8|who would he great in valour|who would be great in valour
# 127:8 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
127:8|rumbled with-gentle sound|rumbled with gentle sound
# 127:8 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
127:8|blows no dust!, May|blows no dust! May
# 127:9 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
127:9|valour and Heroism.|valour and heroism.
# 127:10 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
127:10|. Markandeya spoke:|Markandeya spoke:
# 128:1 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
128:1|and Gandharvas,' went|and Gandharvas, went
# 128:1 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
128:1|his eyes Were beclouded|his eyes were beclouded
# 128:3 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
128:3|first from, the religious|first from the religious
# 128:3 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
128:3|deeply versed in-all sciences|deeply versed in all sciences
# 128:6 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
128:6|wast thou) who|wast thou, who
# 128:7 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
128:7|'The son spoke:|The son spoke:
# 128:7 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
128:7|rescued by, his father|rescued by his father
# 128:7 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
128:7|exist in, the family|exist in the family
# 128:8 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
128:8|'When he, although|When he, although
# 128:8 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
128:8|spoke thus, muni,|spoke thus, O muni,
# 128:8 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
128:8|appointed hist son|appointed his son
# 128:9 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
128:9|'And king Karandhama|And king Karandhama
# 129:2 page image n700-n702 (pp. 655-657): print's quote marks
129:2|thus—' ''" Equal to Marutta|thus—"Equal to Marutta
# 129:2 page image n700-n702 (pp. 655-657): print's quote marks
129:2|as largesse,' Indra was made|as largesse, Indra was made
# 129:2 page image n700-n702 (pp. 655-657): print's quote marks
129:2|with gifts,' and Indra|with gifts, and Indra
# 129:2 page image n700-n702 (pp. 655-657): print's quote marks
129:2|became waiters' to the|became waiters to the
# 129:2 page image n700-n702 (pp. 655-657): print's quote marks
129:2|castes received therefrom some of them gave similar gifts. '' While|castes received; therefrom some of them gave similar gifts." While
# 129:2 page image n700-n702 (pp. 655-657): print's quote marks
129:2|his subject's well|his subjects well
# 129:2 page image n700-n702 (pp. 655-657): print's quote marks
129:2|has'de-' parted to heaven|has departed to heaven
# 129:2 page image n700-n702 (pp. 655-657): print's quote marks
129:2|Aurva's 'hermitage|Aurva's hermitage
# 129:2 page image n700-n702 (pp. 655-657): print's quote marks
129:2|grandfather and 'thy ancestors|grandfather and thy ancestors
# 129:2 page image n700-n702 (pp. 655-657): print's quote marks
129:2|there? '' Who is an enemy? '' How great is my enemy's strength? '' Who am I? '' Who are in my minister's party? 'Or,' Who are my vassal kings? '' Either|there?' 'Who is an enemy?' 'How great is my enemy's strength?' 'Who am I?' 'Who are in my minister's party?' Or, 'Who are my vassal kings?' 'Either
# 129:2 page image n700-n702 (pp. 655-657): print's quote marks
129:2|also? ''Who is wholly|also?' 'Who is wholly
# 129:2 page image n700-n702 (pp. 655-657): print's quote marks
129:2|notice—' "Who behaves quite properly? '' Who must be punished? '' Who must be protected? 'Or,' What men|notice—'Who behaves quite properly?' 'Who must be punished?' 'Who must be protected?' Or, 'What men
# 129:2 page image n700-n702 (pp. 655-657): print's quote marks
129:2|to be subdued,' the place|to be subdued, the place
# 129:2 page image n700-n702 (pp. 655-657): print's quote marks
129:2|disunion? 'Further|disunion?' Further
# 130:1 page image n705 (p. 660)
130:1|Exclaming, "Fie|Exclaiming, "Fie
# 130:1 page image n705 (p. 660)
130:1|towards Anrva's hermitage|towards Aurva's hermitage
# 130:1 page image n705 (p. 660)
130:1|they landed him|they lauded him
# 130:2 page image n705 (p. 660)
130:2|a promise of safety then Approaching|a promise of safety then. Approaching
# 130:2 page image n705 (p. 660)
130:2|broken accents,-" Let that|broken accents,—"Let that
# 130:2 page image n705 (p. 660)
130:2|refuge but thou have mercy|refuge but thou; have mercy
# 130:4 page image n705 (p. 660)
130:4|-- -, '' The king spoke:|The king spoke:
# 130:4 page image n705 (p. 660)
130:4|a great crime It will|a great crime. It will
# 130:5 page image n705 (p. 660)
130:5|The Nagas spoke: -|The Nagas spoke:
# 130:5 page image n705 (p. 660)
130:5|.We have sought thy protection;— shew, us favour|We have sought thy protection; shew us favour
# 130:6 page image n705 (p. 660)
130:6|'Mai'kandeya spoke:|Markandeya spoke:
# 130:6 page image n705 (p. 660)
130:6|parry "the weapon|parry the weapon
# 130:6 page image n705 (p. 660)
130:6|weapons.", Markandeyiijipoke!''|weapons."
# 130:7 page image n705 (p. 660)
130:7|Thereupon Avikshi, noblest|Markandeya spoke: Thereupon Avikshi, noblest
# 130:7 page image n705 (p. 660)
130:7|took up his;bow|took up his bow
# 130:7 page image n705 (p. 660)
130:7|hermitage.;|hermitage.
# 132:1 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
132:1|I Adorable sir|Adorable sir
# 132:4 broken word
132:4|Markandeya sp ke:|Markandeya spoke:
# 132:4 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
132:4|gave them.' a hundred|gave them a hundred
# 132:4 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
132:4|and other gifts'.|and other gifts.
# 132:5 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
132:5|sacrificial priesthood all folk|sacrificial priesthood; all folk
# 133:2 footnote marks read as 'tt-'
133:2|Arshti-shenatt-Him, who|Arshti-shena. Him, who
# 133:2 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
133:2|from him by-force and|from him by force and
# 133:2 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
133:2|his wife she-shall be|his wife she shall be
# 133:2 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
133:2|by our wish; Yet if|by our wish. Yet if
# 133:3 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
133:3|Markandeya spoke:'|Markandeya spoke:
# 133:3 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
133:3|those three princes' seized|those three princes seized
# 133:3 line dropped at page break (pp. 670-671); text from cu+dli+the-markandeya OCR
133:3|on the other side; kings all around, made|on the other side; some took a neutral position. Then Dama, looking at those kings all around, made
# 133:7 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
133:7|There;is another|There is another
# 133:7 dli/the-markandeya 'bearing'
133:7|by hearing arms|by bearing arms
# 133:7 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
133:7|this Bdkshasa form|this Rakshasa form
# 134:3 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
134:3|all that truly..|all that truly.
# 134:4 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
134:4|Markandeya spoke|Markandeya spoke:
# 134:4 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
134:4|was his enemy father|was his enemy's father
# 134:4 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
134:4|"I have got him! both|"I have got him!" both
# 134:4 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
134:4|carried Snmana off|carried Sumana off
# 134:4 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
134:4|who cast of all|who cast off all
# 134:4 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
134:4|such as I am here,' I kill|such as I am here, I kill
# 134:6 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
134:6|the Ifagas who inhabited|the Nagas who inhabited
# 134:7 cu/dli/the-markandeya all 'Indra-dasa' (dasa, no s')
134:7|him, Indra-das'a, to whom|him, Indra-dasa, to whom
# 135:1 OCR h for b ('be'); other OCRs agree
135:1|water-oblation he made|water-oblation be made
# 135:1 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
135:1|twice-born h-dhmans|twice-born brahmans
# 136:2 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
136:2|matter, no-w that|matter, now that
# 136:3 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
136:3|Serpent king,!Dama|Serpent king, Dama
# 136:4 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
136:4|Saiikrandana's son|Sankrandana's son
# 136:4 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
136:4|recognized Dama, Who had|recognized Dama, who had
# 136:4 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
136:4|Narishyanta with - his wife|Narishyanta with his wife
# 136:9 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
136:9|mention them fully By listening|mention them fully. By listening
# 137:11 OCR slip (stray mark, broken word or misread letter); other OCRs checked where in doubt
137:11|magnified in Svarga.'|magnified in Svarga.
# 95:7 speaker line; print uses colon (other OCRs)
95:7|Ruc'i spoke.|Ruc'i spoke:
# 96:1 speaker line; print uses colon (other OCRs)
96:1|Markandeya spoke;|Markandeya spoke:
# 96:3 speaker line; print uses colon (other OCRs)
96:3|Markandeya spoke.|Markandeya spoke:
# 96:4 speaker line; print uses colon (other OCRs)
96:4|Ruc'i spoke;|Ruc'i spoke:
# 114:6 speaker line; print uses colon (other OCRs)
114:6|Nabhaga spoke.|Nabhaga spoke:
# 122:1 speaker line; print uses colon (other OCRs)
122:1|Markandeya spoke;|Markandeya spoke:
# 122:1 dli 'Virya-(Sandra's'
122:1|Viiya-c'andra's|Virya-c'andra's
# ===== Fable review fixes (Dec 2026) =====
# Pargiter's erratum p.469 l.9 "for universel read universal" is applied in HAND (81:8)
70:1|Su-sarman|Su-s'arman
94:4|Su-sarman|Su-s'arman
94:5|Deva-sreshtha|Deva-s'reshtha
# 49:15 footnote mark left after the word
49:15|Seven rishis'|Seven Rishis
130:4|*|The king spoke:\nMarutta has given way to wrath which has become fixed in a great crime. It will be hard, I think, to turn away the wrath of him, thy son.
130:7|*|Markandeya spoke:\nThereupon Avikshi, noblest of kshatriyas, took up his bow and accompanied by his wife went in haste to Bhargava's hermitage.
81:11|the Savitri thou art|the Savitri, thou art
49:8|varma-vat and a|varma-vat; and a
# Pargiter's Piśāća (as Pis'ac'ika at 57:6)
8:38|Pisac'as, Bhutas|Pis'ac'as, Bhutas
8:38|Vetalas, Pisac'as|Vetalas, Pis'ac'as
43:2|Pisac'as|Pis'ac'as
48:15|Pisac'as|Pis'ac'as
49:4|Pisac'as|Pis'ac'as
92:1|Pisac'as|Pis'ac'as
96:4|Pisac'as|Pis'ac'as
# stray accent apostrophes (long A)
102:1|A'ditya|Aditya
115:3|A'gastya|Agastya
96:4|A'radhya|Aradhya
137:3|A'gneya|Agneya
# c' for Pargiter's ć
58:18|Krauncas|Kraunc'as
94:2|Arcish-mat|Arc'ish-mat
# 130:2 space before the closing quote
130:2|dear father '—|dear father'—
130:2|mother! '—|mother!'—
130:2|dear child '—|dear child'—
`;
// END MP_READ

const GARUDA_FIX: [RegExp, string][] = [
  [/\b(SOTA|SOta|SuTA|Sota)\b/g, "Suta"],
  [/^[.,\s-]+(?=[A-Z])/g, ""], // specks before the first word
  [/(?<=\s[a-z]+)\.\.(?=[a-z])/g, " "],
  [/(?<=[A-Z][a-z]+)\.(?= said\b)/g, ""],
];

/** Misreadings that are plain from the sense, "as read|as printed", replaced wherever they stand. */
const GARUDA_SLIPS = String.raw`
Anass$t|Anasuya
Why.did Vyasa"|Why did Vyasa
me"flBtated|meditated
#nd|and
Arvakasrotas%|Arvakasrotas
untoPushti|unto Pushti
h% puts|he puts
Kqjshna|Krishna
GaRay|Garuda,
KuluKa|Kuluka
vHoum|Houm
R.UDRA|Rudra
jdra said|Rudra said
conGh-shell|conch-shell
according 40|according to
4;hat|that
club,il0tus|club, lotus
AtharVaVeda|Atharvaveda
by 3 king|by a king
welUformed|well-formed
sky,, at the time„|sky, at the time
S.uta|Suta
desisted m-2|desisted
nOon|noon
riveT|river
pupH|pupil
ashe$|ashes
Vishv6dev4s|Vishvedevas
Vishv6devah|Vishvedevah
4nane|soul) name
The1.1, blades|The blades
inL-it|in it
forms'1|forms
ilUgotten|ill-gotten
wiH be blest|will be blest
an 4 the.|and the
AgnyadhJInarri|Agnyadhanam
tGanapati|(Ganapati)
TaUshaka|Takshaka
sWenre|severe
MahJUKaushika|Maha-Kaushika
BRAHMA sard|Brahma said
SaIutation|Salutation
rVioon|Moon
wa9 called|was called
T9ra|Tara
KshatrarJharma|Kshatradharma
lOevamidusha|Devamidusha
SuVrata|Suvrata
aWay|away
inCongehiality|incongeniality
eXtreme|extreme
bloodispittiflg, fouUsmell|blood spitting, foul-smell
cWp up|crop up
derangedTPittam|deranged Pittam
PramehaK|Prameha
intoIer able|intolerable
toKaphaja|to Kaphaja
SrashtiL|Srashta
TriphaU|Triphala
vermiUcoloured|vermil-coloured
01 a Wow|of a blow
dera&gedJJ&yu|deranged Vayu
asRakta|as Rakta
i$, thelower|in the lower
calledJNakuIandhyam|called Nakulandhyam
peculiaratoBinfant|peculiar to infant
action 01|action of
sinu9es,more|sinuses, more
5Jow|Now
niDuth|mouth
asParigha|as Parigha
chyJe|chyle
andKesharam|and Kesharam
andChillakam|and Chillakam
rmddJe|middle
1ambative|lambative
PippaTi|Pippali
ApimaVga|Apamarga
PiLtram|Patram
caMed|called
AsiUinga|Asilinga
AgniHotra|Agnihotra
bodtly Jimb9|bodily limbs
honse-hoJders|householders
discus-wiHdiiig|discus-wielding
fKet|feet
OSushruta|O Sushruta
peculiar4to|peculiar to
UdaVarti|Udavarta
RomaVidhvansa|Romavidhvansa
DHANVANTAR I|Dhanvantari
Na'RADA|Narada
`.trim().split("\n").map((r) => r.split("|"));

// Hand corrections, "chapter:verse|as read|as printed" (same marks as above).
const GARUDA_HAND = String.raw`
`;

function garudaHand(chapter: number, verses: Verse[]) {
  hand(chapter, verses, GARUDA_HAND);
}

// ─────────────────────────────────────────── Garuda (M. N. Dutt, 1908) ───────────────────────────────────────────

/**
 * Where each of the 248 chapters begins, "leaf:y" in the Cornell scan's page numbering. Nearly all are the printed
 * "CHAPTER n." lines as the OCR read them; set by hand: 39 (the book prints no heading: leaf 114 at the question that
 * opens it), 81 and 229 (headings read badly), 163-165 (in the pages taken from the second scan, "g" leaves).
 */
const GARUDA_HEADS = `22:1002 25:1360 30:887 31:994 35:298 37:1439 42:587 44:918 45:1591 47:335 47:1682 51:1219 54:1147 55:1677 57:532 68:1344 70:1730 72:233 74:238 77:814 79:997 80:761 81:1097 84:1502 85:1668 86:1128 87:1894 88:1217 89:1772 90:1792 93:1241 98:236 102:630 103:1413 108:285 108:1848 110:718 111:665 114:1100 116:1816 120:206 120:1705 123:216 126:1814 128:992 131:1534 134:305 138:1693 147:730 151:928 158:917 161:567 163:1300 165:300 166:943 168:310 169:1488 170:1104 173:300 178:290 180:292 181:1683 183:1377 185:610 186:899 196:561 198:314 201:1825 207:1515 212:1521 216:1099 219:1052 221:1089 223:1228 224:601 225:1460 227:242 228:324 228:1653 229:753 230:400 233:1680 236:1211 246:280 251:1344 254:625 258:1774 264:1258 267:1476 276:826 277:320 279:343 281:1006 283:871 287:1020 292:1286 301:1488 302:1915 305:628 311:318 313:279 315:301 316:293 316:1834 317:1709 326:1521 330:1277 336:1172 339:1006 345:1023 349:310 352:339 354:911 360:1116 367:738 375:619 376:1206 378:1325 379:889 380:923 382:287 383:777 384:901 386:1046 388:1906 389:1347 391:314 393:1217 396:253 399:1542 401:657 404:277 406:1659 408:1424 409:1007 410:1192 411:1604 413:1692 418:663 424:259 427:599 429:1284 432:636 437:1693 439:659 443:1441 447:305 458:1348 460:1653 463:618 465:1171 466:1937 470:1178 472:307 475:478 479:1066 485:1533 489:295 493:1528 498:1614 506:1474 512:520 g516:655 g519:1519 g524:3538 517:1498 523:1255 526:995 533:1491 536:1104 540:315 549:1560 551:1704 555:643 557:717 558:1550 561:1272 565:1120 568:1657 572:696 574:290 581:319 582:1408 586:1646 590:289 592:1445 596:906 597:309 599:1531 603:884 604:939 606:620 617:1353 624:557 630:688 634:1732 638:523 640:713 641:1881 643:671 650:1712 654:282 655:569 656:1004 657:1280 660:342 662:557 665:1507 669:295 670:1299 672:273 673:1000 675:374 677:1715 679:1750 682:311 682:1840 686:990 688:276 691:269 692:285 693:1518 698:1156 700:502 703:1054 704:1381 709:301 717:337 723:491 738:1460 741:255 749:1130 753:520 754:1312 757:1553 762:1094 766:1089 768:280 769:264 772:664 774:709 776:1672 780:771 781:1796 786:1475 791:1544 793:590 794:674`.split(" ");

/**
 * The Cornell copy lacks printed pages 495-504 (its leaf 515 is page 494, leaf 516 is page 505). Those ten pages are
 * taken from the Google scan's leaves 515-524, whose page images are twice the size.
 */
async function garudaPages() {
  const own = pages(await scan("garuda", "xml"));
  const other = pages(await scan("garuda", "xml", SECOND.garuda[0])).slice(515, 525).map((p) =>
    p.map((l) => ({ words: l.words.map((w) => ({ ...w, l: w.l / 2, r: w.r / 2 })), y: l.y / 2, size: l.size / 2 })),
  );
  const at = (lines: Line[], leaf: string) => ({ lines, leaf });
  return [
    ...own.slice(0, 516).map((l, i) => at(l, String(i))),
    ...other.map((l, i) => at(l, `g${515 + i}`)),
    ...own.slice(516, 796).map((l, i) => at(l, String(516 + i))),
  ];
}

/** A page without its running head, ornaments, signature marks and footnotes (which start at a "*"). */
function garudaBody(page: Line[]) {
  // Lines that are mostly punctuation are specks and the rule above the footnotes.
  let ls = page.filter((l) => /[A-Za-z]{2}|^\W*[OAI]\W*$/.test(text(l)) && text(l).replace(/[^A-Za-z0-9]/g, "").length > text(l).replace(/\s/g, "").length * 0.45);
  const head = ls.slice(0, 3).findIndex((l) => /PURAN|URANA|RAHAM|GARU|JKANA/i.test(text(l)) && text(l).length < 45);
  if (head >= 0) ls = ls.slice(head + 1);
  // A head the OCR could not read: the page's first line, set off from the text by a wider gap.
  else if (ls.length > 1 && ls[0].y < 400 && ls[1].y - ls[0].y > 72) ls = ls.slice(1);
  const notes = ls.findIndex((l) => /^\*+\s*["'A-Z]|^•f </.test(text(l)) || (l.y > 1500 && /^[†tf]\s+[A-Z]/.test(text(l))) || (l.y > 1400 && /^[1iI]\s+[A-Z].*\b2\s+[A-Z]/.test(text(l))));
  if (notes >= 0) ls = ls.slice(0, notes);
  return ls.filter((l, i) => !(i >= ls.length - 2 && text(l).length < 6 && l.words[0].l > 400 && !/[.!?]$/.test(text(l))));
}

const GARUDA_HEADING = /^\W{0,3}(CH|OH|tH|CM|Ch|ch)[^a-z]{0,20}$|^\W{0,3}[Cc]hapter\s+\w+\W*$/;

async function garuda() {
  const book = await garudaPages();
  const heads = GARUDA_HEADS.map((h) => ({ leaf: h.split(":")[0], y: Number(h.split(":")[1]) / (h.startsWith("g") ? 2 : 1) }));
  const chapters: string[][][] = []; // chapter → paragraphs → lines
  let next = 0;
  for (const { lines: page, leaf } of book) {
    let lines = garudaBody(page);
    // Leaf 175 ends with the rest of a footnote table of the lunar mansions, which carries no mark there.
    const table = leaf === "175" ? lines.findIndex((l) => /stars like a crouching/.test(text(l))) : -1;
    if (table >= 0) lines = lines.slice(0, table);
    for (const [i, l] of lines.entries()) {
      let opens = false;
      while (next < heads.length && heads[next].leaf === leaf && l.y >= heads[next].y - 15) {
        chapters.push([]);
        next++;
        opens = true;
      }
      const s = text(l);
      if (!chapters.length || /^THE END/.test(s)) continue;
      // The heading line itself, however it was read ("CHAPTER Gil." is CII).
      if (s.length < 36 && (GARUDA_HEADING.test(s) || (opens && /^\W{0,3}[COtSc(].{0,3}(HA|MA|ha)/.test(s)))) continue;
      // The lines drift across a page, so the margin is taken from the lines around this one.
      const margin = Math.min(...lines.slice(Math.max(0, i - 3), i + 4).map((x) => x.words[0].l));
      const paras = chapters[chapters.length - 1];
      // An indented line starts a paragraph, unless the one before it plainly runs on.
      const prev = paras.at(-1)?.at(-1) ?? "";
      const runsOn = /-$/.test(prev) || /^[a-z]/.test(s) || (/[a-z,]$/.test(prev) && !/^\S+ said\b/.test(s));
      if (opens || !paras.length || (l.words[0].l - margin > 30 && !runsOn)) paras.push([s]);
      else paras[paras.length - 1].push(s);
    }
  }
  if (chapters.length !== 248) throw new Error(`garuda: ${chapters.length} chapters placed, 248 expected (next head ${GARUDA_HEADS[next]})`);

  const count = new Map<string, number>();
  for (const c of chapters) for (const x of c) for (const l of x) for (const w of l.match(/[A-Za-z]+/g) ?? []) count.set(w, (count.get(w) ?? 0) + 1);
  const { known, cross, word, join, tally } = await repairs("garuda", count);

  const clean = (s: string) => {
    let t = s
      .replace(/''/g, '"')
      .replace(/[*†‡§¶�^|■•«»€{}<>\\@~_]+/g, "")
      .replace(/([,.;:!?"'])\s?(?:[fJ+£$%X]|II|1\[|T\[)(?=\s|$)/g, "$1")
      .replace(/(^|\s)(?:[fJt+£%]|II|1\[|T\[)(?=\s|$)/g, "$1")
      .replace(/(^|[\s"'(—-])0(?=$|[\s,!"'])/g, "$1O")
      .replace(/(^|[\s"'])l(?=\s)/g, "$1I")
      // The long-a of Dutt's Sanskrit words read as "£"; a note's "1" glued to the word it marks; doubled stops.
      .replace(/(?<=[A-Za-z])£|£(?=[a-z])/g, "a")
      .replace(/([a-z]{3,})1(?![\dA-Za-z])/g, "$1")
      .replace(/,{2,}/g, ",")
      .replace(/(?<=[A-Za-z])\.\.(?!\.)/g, ".")
      .replace(/,;/g, ";")
      .replace(/([.!?;])\.?t(?=\s|$)/g, "$1")
      .replace(/([a-z]{2,})\.t(?=\s)/g, "$1.");
    // "I" read as "1", "O" as "0"; long a of the Sanskrit words read as S, A, 4 or 5 inside a word ("VySsa", "NarAyana").
    t = t
      .replace(/(^|[\s"'—-])1(?=\s+[a-z])/g, "$1I")
      .replace(/\b1he\b/g, "The")
      .replace(/\b([06])(?=[fm]\b)/g, (m) => (m === "0" ? "O" : "o"))
      .replace(/\bOm\b|\bOf\b/g, (m, at: number, all: string) => (m === "Of" && /[a-z,]\s$/.test(all.slice(0, at)) ? "of" : m))
      .replace(/(?<=[a-z])[S45](?=[a-z]|(?![A-Za-z0-9'’]))/g, "a")
      .replace(/(?<=[a-z])A(?=[a-z]|(?![A-Za-z]))/g, "a")
      .replace(/(?<=[a-z])S(?=')/g, "a");
    for (const [was, now] of GARUDA_SLIPS) t = t.split(was).join(now);
    for (const [re, to] of GARUDA_FIX) t = t.replace(re, to);
    t = cross(t.replace(/\s+/g, " ")).replace(/[A-Za-z]+/g, word);
    t = t
      .replace(/(^|[,:;—]\s?|[.!?]\s(?=" [A-Z]))" /g, '$1"')
      .replace(/ "(?=\s|$)/g, '"')
      .replace(/ ([,.;:!?])/g, "$1")
      .replace(/\s?:\s?—\s?/g, ":—")
      .replace(/ ?— ?/g, "—")
      .replace(/([a-z])- (?=[a-z])/g, "$1-")
      .replace(/([a-z]+)\.([a-z]+)/g, (m, x: string, y: string) => (x.length < 2 || y.length < 2 ? m : known(x) && known(y) ? `${x} ${y}` : known(x + y) ? x + y : m))
      .replace(/ {2,}/g, " ")
      .trim();
    // The speakers are printed in small capitals, which the OCR returns in mixed case ("SankaRA said").
    const name = (w: string) => w[0].toUpperCase() + w.slice(1).toLowerCase();
    return t
      .replace(/^said the god (\w+)/i, (_, w: string) => `Said the God ${name(w)}`)
      .replace(/^([A-Za-z']{3,})(?=\s*(?:said\b|:—))/i, name)
      .replace(/^([A-Z][a-z]+) SAID\b/, "$1 said");
  };

  await resetVersion("garuda-purana", "dutt-gp");
  let total = 0;
  for (let i = 0; i < chapters.length; i++) {
    const verses: Verse[] = [];
    for (const x of chapters[i]) {
      let t = clean(join(x));
      // Chapter 5's names carry the reference numbers of a glossary printed as a footnote ("Lakshmi,5 Dhriti,6").
      if (i === 4) t = t.replace(/(?<=[A-Za-z],?)(?:i[\do]|l8|\d{1,2}|(?<=,)[ng])(?=[\s.,)]|$)/g, "");
      if (/[A-Za-z]{2}/.test(t)) verses.push({ v: String(verses.length + 1), t });
    }
    garudaHand(i + 1, verses);
    if (!verses.length) console.log(`  chapter ${i + 1}: no text`);
    await writeChapter("garuda-purana", "dutt-gp", "gp", i + 1, verses);
    total += verses.length;
  }
  console.log(`garuda-purana/dutt-gp: ${chapters.length} chapters, ${total} verses, ${tally.crossed} words taken from a second scan`);
}

// ─────────────────────────────────────────── check ───────────────────────────────────────────

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/(\w)-\s+(\w)/g, "$1$2")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/**
 * As check-ia-batch-c.ts: every 8-word window of every verse looked up in the download. Here the download is taken
 * page by page with running heads, footnotes and margin numbers removed, so a window across a page break is found.
 */
async function check(name: keyof typeof SCANS) {
  const scanned = name === "garuda" ? (await garudaPages()).map((p) => p.lines) : pages(await scan(name, "xml"));
  if (name === "markandeya") setBody(scanned);
  const raw = scanned
    .flatMap((p) => (name === "garuda" ? garudaBody(p) : body(p).lines).map((l) => text({ ...l, words: l.words.filter((w, i) => !(i === 0 && /^\d{1,3}$/.test(w.t))) })))
    .join("\n");
  const whole = norm(await scan(name, "txt"));
  const rw = norm(raw).split(" ");
  const grams = new Set<string>();
  for (let i = 0; i + 8 <= rw.length; i++) grams.add(rw.slice(i, i + 8).join(" "));
  const dir = path.join(ROOT, "data", "texts", `${name}-purana`);
  const files = (await readdir(dir, { recursive: true })).filter((f) => f.endsWith(".json"));
  let found = 0, all = 0, units = 0, junk = 0, notes = 0, chars = 0, words = 0, unknown = 0;
  const vocab = await loadVocab();
  const worst: string[] = [];
  const junkRefs: string[] = [];
  for (const f of files) {
    const c = JSON.parse(await readFile(path.join(dir, f), "utf8"));
    for (const v of c.verses as Verse[]) {
      units++;
      chars += v.t.length;
      for (const w of v.t.match(/[A-Za-z]+/g) ?? []) {
        words++;
        if (/^[a-z]+$/.test(w) && !vocab.has(w)) unknown++;
      }
      const j = /[\^§«»|<>■\\{}=#]|[a-z][A-Z]|\d/.exec(v.t);
      if (j) { junk++; junkRefs.push(`${c.chapter}:${v.v} "${v.t.slice(Math.max(0, j.index - 30), j.index + 30).replace(/\n/g, " / ")}"`); }
      if (/\b(Calcutta|Bombay|Appendix|Poona) (edition|reads|Appendix)|\bcf\.|\bibid\b|\bp\.\s?\d/i.test(v.t)) { notes++; worst.push(`note? ${c.chapter}:${v.v}`); }
      for (const line of v.t.split(/\n+/)) {
        const w = norm(line).split(" ").filter(Boolean);
        for (let i = 0; i + 8 <= w.length; i += 8) {
          const win = w.slice(i, i + 8).join(" ");
          all++;
          if (grams.has(win) || whole.includes(win)) found++;
        }
      }
    }
  }
  console.log(`${name}: ${files.length} chapters, ${units} verses, ${chars} characters, ${words} words`);
  console.log(`  ${((100 * found) / (all || 1)).toFixed(2)}% of ${all} 8-word windows found in the download`);
  console.log(`  ${junk} verses with OCR-looking junk, ${notes} that look like a footnote, ${((100 * unknown) / words).toFixed(2)}% lower-case words not in the word list`);
  for (const x of junkRefs.slice(0, 40)) console.log(`  junk ${x}`);
  for (const x of worst.slice(0, 40)) console.log(`  ${x}`);
}

async function main() {
  const [a, b] = process.argv.slice(2);
  if (a === "markandeya") await markandeya();
  else if (a === "garuda") await garuda();
  else if (a === "check" && (b === "markandeya" || b === "garuda")) await check(b);
  else throw new Error("usage: npx tsx scripts/import-puranas.ts markandeya | garuda | check <name>");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
