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

// BEGIN GARUDA_VOTE
// Word-by-word corrections from aligning the output against seven independent OCRs of the same typesetting (archive.org
// garudapuranam00duttgoog and in.ernet.dli.2015.280084 of the 1908 printing; in.ernet.dli.2015.176265, 189319, 33649,
// 176257 and 33651, the 1987 Cosmo photographic reprint in three volumes): where the other readings outvote this scan's
// non-word with an English word of the same shape. Format as garudaRows; GP_NO_VOTE=1 writes the text they were made against.
const GARUDA_VOTE = String.raw`
1:1|Sarajwati.|Saraswati.
2:3|relale|relate
2:14|Yoga aad|Yoga and
5:2|high-fouled|high-souled
5:5|Pukstya,|Pulastya,
5:5|Riddhi,ia|Riddhi
6:2|bora|born
6:5|Yimi,|Yami,
6:13|Gamda|Garuda
11:2|hearj,|heart,
11:2|rtiroat,|throat,
11:3|Jeight|Eight
11:5|Accorng|According
12:6|Vinatafs|Vinata's
13:2|lsathern|leathern
13:2|j:he|the
15:2|Sdlf,|Self,
16:1|Bhyana|Dhyana
16:2|dkyana,|dhyana,
18:3|Ptndaf|Pinda
23:13|lillusion,|illusion,
30:7|Iwdra.|Indra.
31:7|sweet-cented|sweet-scented
31:7|fthe|the
31:8|Satya. Omr|Satya. Om
31:8|Artanta.|Ananta.
31:10|rthe|the
32:6|perform.L|perform
33:3|worship'I|worship
36:1|crimfson-coloured|crimson-coloured
42:5|Vidyjj,|Vidya,
45:2|Narayaa|Narayana
45:3|conch-sheB.|conch-shell.
45:3|Antruddha|Aniruddha
45:3|Padmanabba|Padmanabha
45:4|formi|form
45:4|conch-dhell.|conch-shell.
45:5|icolosr,|colour,
45:7|Nauayana|Narayana
45:8|Lakshml|Lakshmi
48:6|Nagasv|Nagas
48:8|"Hise|"Rise
49:8|Rfahma,|Brahma,
50:5|Bfahmana|Brahmana
50:11|Bhiksha|Bhikshu
55:3|the MIechchhas|the Mlechchhas
55:3|MIechchhas|Mlechchhas
56:2|Varslias.|Varshas.
61:4|ceremohies.|ceremonies.
61:5|Moon, Suh|Moon, Sun
61:6|Capricorrtus,|Capricornus,
62:1|when,.n|when
62:1|chldren;|children;
62:3|Modn|Moon
63:3|Thoser|Those
65:25|miserfiiness.|miserliness.
65:26|fore-bead|fore-head
65:27|auspfcfousness|auspiciousness
65:28|Fore-bead,|Fore-head,
67:1|Fife-God,|Fire-god,
67:2|occtflt|occult
67:2|pfe-efninently|pre-eminently
68:5|eopper-coloured|copper-coloured
68:6|Greeti,|Green,
68:7|Kurnuda|Kumuda
69:10|at twa|at two
71:3|flre-fly|fire-fly
75:1|prieed|prized
81:8|Gaudaki,|Gandaki,
81:11|dieities|deities
81:11|Havi,|Hari,
82:3|Jotus|Lotus
83:2|Rudray|Rudra
83:13|Sbraddlha|Shraddha
83:15|Bnahmai|Brahma
85:1|Whethef|Whether
85:1|bofn|born
85:1|felations|relations
85:1|Othef|Other
85:1|pfeceptors,|preceptors,
85:2|Kufukshetra|Kurukshetra
86:2|gpd,|god,
88:5|Jife|Life
88:7|Manxes|Manes
89:4|"Vou|"You
89:6|Vaishyds|Vaishyas
89:12|Pjtris|Pitris
89:14|precedure,|procedure,
92:2|beaviiful|beautiful
93:6|new-borra|new-born
94:7|corisecreted|consecrated
96:6|Puratlas.|Puranas.
96:7|xite|rite
96:17|at ny|at any
96:21|ownl|own
97:1|Avater.|Water.
98:4|Dharrna|Dharma
99:7|conjfent|consent
99:12|pjecious|precious
102:2|togs|logs
105:7|eiephant,|elephant,
105:9|Chdndrayana|Chandrayana
107:1|Dhrma|Dharma
108:1|ohly|only
108:4|chanber,|chamber,
109:4|Whfcre|Where
109:8|is,i|is
110:4|gopd.|good.
112:1|mtnds|minds
113:4|fcetalj|foetal
114:4|acta|acts
115:2|does npt|does not
117:1|"Qbeisance|"Obeisance
117:1|tqath-brushes|tooth-brushes
117:1|Qbeisance|Obeisance
117:2|lqve|love
120:1|Fhalguna,|Phalguna,
120:1|Martdas,|Mandas,
129:1|whicli|which
129:1|Kaoila|Kapila
130:1|moon'j|moon's
130:1|moonfs|moon's
130:2|the Bralunanas on|the Brahmanas on
132:3|Jiappy|Happy
133:2|royai|royal
135:4|Cliaitra|Chaitra
136:1|refrairii|refrain
137:1|Godidess|Goddess
138:3|Visudeva.|Vasudeva.
139:12|Ndw hear|Now hear
140:1|Biiarata|Bharata
141:5|ye ndt|ye not
142:1|Vibbishana,|Vibhishana,
142:1|riayagriva,|hayagriva,
142:3|d.iy,|day,
142:3|withput|without
142:3|Kaushika. Hrs|Kaushika. His
143:2|priae|prize
143:5|Lanki.|Lanka.
143:6|Lakshrhana|Lakshmana
143:7|monkeys-army,|monkey-army,
144:2|rishna had|krishna had
145:1|Chitrlngada|Chitrangada
145:3|Tnen|Then
145:4|led bv|led by
145:4|Bliishma|Bhishma
145:5|Bliishma,|Bhishma,
147:2|nan-relish|non-relish
147:8|succcesbive|successive
150:3|suppreesed.|suppressed.
151:1|Tomiting,|Vomiting,
152:2|pain iu|pain in
152:2|smen,|semen,
155:4|cbnip'lains|complains
156:6|resort td|resort to
156:6|drgans|organs
156:6|folind|found
156:6|urinej|urine
156:6|bprjey|barley
156:6|burst. Pn|burst. In
157:1|Jburning|Burning
157:1|of dty|of dry
158:5|bodiry|bodily
160:13|Rroves|Proves
162:9|swellbg|swelling
162:9|sobtide,|subside,
162:11|bodf.|body.
163:3|Eiysipelas,|Erysipelas,
163:4|origm|origin
164:1|absencei|absence
164:1|bcarcerated|incarcerated
164:1|Yessela|Vessels
164:4|reddishi|reddish
164:4|experienced tn|experienced in
164:7|elevatedi|elevated
164:10|twhite,|white,
166:3|pafsy.|palsy.
166:4|bonesr|bones
166:10|Kaldya|Kaliya
167:1|ulear,|blear,
167:4|Tvpes|Types
168:2|abaut|about
168:7|jwhich|which
171:3|Doslias|Doshas
171:3|copper-poloured|copper-coloured
171:3|Jdestroy|Destroy
171:6|ufri'on,|union,
173:1|Yayu,|Vayu,
176:1|jmilk,|milk,
177:3|lmpotency|impotency
179:1|diseasetis|diseases
180:3|Viana|Vana
181:5|Maghi|Magha
181:10|siiifting|shifting
181:11|latally|fatally
182:3|tjpes|types
183:1|covejred|covered
183:3|nervest.|nerves.
183:3|traiibparent|transparent
183:5|throjgh|through
187:1|melis|melts
187:1|lorm|form
189:1|Pichchhitam hrashed)|Pichchhitam thrashed)
190:1|Ulciers|Ulcers
190:2|bleediijg,|bleeding,
190:2|Vlyu|Vayu
191:3|bone-jioint.|bone-joint.
192:3|Jhairs,|Hairs,
192:5|(Guel)|(Gruel)
192:5|system, aad|system, and
192:5|(asafcetida)|(asafoetida)
192:5|Migadbis|Magadhis
192:5|Kaliilga|Kalinga
192:5|Doshast|Doshas
193:2|affe.ctionaj|affections
193:2|samp|same
193:2|intermiitent|intermittent
193:3|cookrd|cooked
194:1|slnuld|should
195:1|firo|fire
195:1|peripd|period
196:3|Jiti,|Jati,
200:1|united, bv|united, by
200:1|SUiva,|Shiva,
200:1|collyriutn.|collyrium.
200:1|floweraj|flowers
203:1|A drv|A dry
203:1|know ker|know her
203:2|ffowers,|flowers,
203:2|fevr|fever
204:1|achincr|aching
205:1|re-producjive|re-productive
205:1|Kumkuin,|Kumkum,
207:2|systefn.|system.
211:1|hral|heal
212:2|deitv,|deity,
214:1|(▼enom).|(▼venom).
214:1|Plastess|Plasters
216:1|Telieve|Relieve
217:1|lelt.|left.
217:1|eitjht|eight
217:1|Vachfi,|Vacha,
218:1|kches|itches
218:1|Nthis|This
218:1|Harj|Hari
219:1|undecayrng|undecaying
219:2|Mantrara.|Mantram.
223:1|Brahinini|Brahmani
225:1|Vauna.|Varuna.
226:2|Nomas,|Homas,
227:2|Jand|And
227:2|(honeyl.|(honey.
227:2|Bhringarija|Bhringaraja
227:2|Sudhd,|Sudha,
227:2|Rasd,|Rasa,
229:1|twice-bora|twice-born
229:2|Wathe|Bathe
229:2|house-holdet|house-holder
229:3|measurs,|measure,
229:5|self-cpntrolled,|self-controlled,
229:5|Hastl|Hasta
229:7|blacky|black
229:12|Sayjng|Saying
229:12|lpwest|lowest
229:12|eatintj|eating
229:12|Risliis|Rishis
229:12|Yaruna|Varuna
229:14|AMitya|Aditya
231:4|mankey|monkey
231:4|dnly|only
231:7|fiumbe'r|number
232:1|Wfar|War
232:1|Dbairma|Dharma
232:1|Faila;.|Paila;.
232:1|Vyftsa,|Vyasa,
232:2|asquined|acquired
232:2|alj,|all,
232:2|shajl|shall
232:2|Dinijnutive|Diminutive
232:2|vijfy|vilify
232:2|Rnjas|Rajas
233:2|progenitoc|progenitor
234:1|re-burn|re-born
234:1|re-boni|re-born
234:1|re-borh|re-born
234:1|ohe,|one,
234:1|twice-bdrh|twice-born
234:1|speV'm;|sperm;
234:1|Mnto|Unto
234:1|O.akra)|Chakra)
235:2|whire|while
235:3|ther.|ether.
235:4|Nescienee|Nescience
236:1|Vedintins.|Vedantins.
236:1|Vedinta|Vedanta
236:1|Chandila,|Chandala,
236:1|'idiscouises|'discourses
236:2|Purugha,|Purusha,
239:1|cetebrator.|celebrator.
239:1|Janlrdana.|Janardana.
240:1|Govindaj|Govinda
242:3|uhmahifest,|unmanifest,
243:1|thousand-headtd,|thousand-headed,
243:1|mvself|myself
243:2|Deathj|Death
244:3|knowledge, tp|knowledge, to
244:3|CVeisance|Obeisance
244:3|VasMdeva,|Vasudeva,
244:4|fiirnly|firmly
244:4|of thv|of thy
244:4|which js|which is
244:4|rpceptivjty,|receptivity,
245:1|A Prinayama|A Pranayama
245:1|tiue,|true,
245:1|Brainnana.|Brahmana.
247:1|Giti|Gita
248:1|Cease tp|Cease to
`;
// END GARUDA_VOTE

// BEGIN GARUDA_READ
// The proofreaders' corrections from reading every chapter against the other OCRs and the page images (Cornell leaves
// n<leaf>, Google leaves g<leaf>). Format as garudaRows, applied after GARUDA_VOTE, in that table's verse numbering.
const GARUDA_READ = String.raw`
# reader A: chapters 1-58
# chapter 1 (pages n22-n25 viewed)
1:1|Having-adored|Having adored
1:1|devoted ' to|devoted to
1:1|forest of r aimisha while -making|forest of Naimisha while making
1:1|sinless p Vishnu|sinless Vishnu
1:1|-Sounaka|Sounaka
1:1|having' asceticism|having asceticism
1:1|of..sacrifices|of sacrifices
1:3|the'quality|the quality
# page n24: "Sankhya,*"
1:3|the Sankhya which|the Sankhya, which
1:3|communicated [to|communicated to
1:3|Anasuya His|Anasuya. His
1:3|obtained "it|obtained it
1:3|other feats, in his|other feats. in his
1:3|born ass Rama|born as Rama
# chapter 2
2:1|Why.did Vyasa" describe|Why did Vyasa describe
2:4|Vipras,what|Vipras, what
2:8|O VYASA,|O Vyasa,
2:10|do not? know|do not know
2:11|—! meditate|—I meditate
2:11|science of all|essence of all
2:11|I Meditate. I meditale|I meditate. I meditate
2:11|(Qm)|(Om)
2:11|the Yakshas,. the|the Yakshas, the
2:11|his. feet|his feet
2:11|exist and' whose|exist and whose
2:11|pearls" are|pearls are
2:11|do meditate. 1|do meditate.
2:12|Rudra-Having|Rudra. Having
2:12|of alt essence|of all essence
2:13|tell uswho|tell us who
2:13|O Hari. I|O Hari.
2:15|OJRudra|O Rudra
2:17|[with him|with him
2:18|Nagas,.and|Nagas, and
2:19|You will: release|You will release
# chapter 4
4:3|intellect mind, the Tattvvas|intellect, mind, the Tattwas
4:4|Vaikdrika|Vaikarika
# page n33: "renouned" (second renouncing), "fruts" (all OCRs, page n34)
4:6|being renounced by him that form|being renouned by him that form
4:6|[that said We shall|[that said 'We shall
4:6|movement Sarpana)|movement (Sarpana)
4:7|with fruits and roots|with fruts and roots
4:7|region of, Brahma|region of Brahma
# chapter 5 (footnote numbers removed, pages n36-n37)
5:2|matchless, in beauty|matchless in beauty
5:2|sons, Prima and|sons, Prana and
5:2|Urjja. seven|Urjja seven
5:3|Swadha. gave birth to Mena. and|Swadha gave birth to Mena and
5:4|person Satarupa. bore|person Satarupa bore
5:5|Tushtij Pushti|Tushti, Pushti
5:5|Santi,ia Riddhi Kriti.|Santi, Riddhi, Kriti.
5:5|Sambhutij. Smriti, Priti,2i Kshama|Sambhuti, Smriti, Priti, Kshama
5:5|Khyati Sati,|Khyati, Sati,
5:5|Kama Chala, Dafpa, Niyamaa and Dhritia as|Kama, Chala, Darpa, Niyama and Dhriti as
5:5|Santosha and Pushti Lobha.7 Medha brought forth Shiutao. and Kriya, Dandamu, Laya and Vinaya and Buddhi,ia Bodhia and|Santosha and Pushti Lobha. Medha brought forth Shruta and Kriya, Dandam, Laya and Vinaya and Buddhi, Bodh and
5:5|Vyavasayai as|Vyavasaya as
5:5|Kirti Yacas.19|Kirti Yacas.
5:6|Harsha.21|Harsha.
5:6|saying" You|saying "You
# chapter 6 (pages n37-n42)
6:1|Hart said|Hari said
6:1|whose sen was|whose son was
6:1|then said" sit|then said "sit
6:1|his tight thigh|his right thigh
6:2|ten-thousand years|ten thousand years
6:3|He - then|He then
6:3|Narada saying" You|Narada saying "You
6:3|Maheshwara, saying" Having|Maheshwara, saying "Having
6:5|Vishwi gave|Vishwa gave
6:6|Shishiia|Shishira
6:6|Dh&ta|Dhata
6:7|Pralhada/s|Pralhada's
6:7|Van a was|Vana was
6:11|Sinhiki Vyansha|Sinhika Vyansha
6:13|Vinata. gave|Vinata gave
6:13|poisonous-serpents|poisonous serpents
6:14|to tree creepers|to trees, creepers
6:14|Raka-has|Rakahas
6:15|Maruts! forty nine in number viz.,|Maruts, forty nine in number, viz.,
6:15|Ekashukra,. Dwishukra|Ekashukra, Dwishukra
6:15|Dura-mitra|Duramitra
6:15|Etadrikshal Mita|Etadriksha, Mita
6:15|Labha.Kama|Labha, Kama
# chapter 7
7:3|Hranr|Hram
# page n42 prints "saluation" (all OCRs)
7:3|salutation unto the moon|saluation unto the moon
7:4|Arghya,. water|Arghya, water
7:4|(the withdrawal of life)..|(the withdrawal of life).
7:5|"Om, Haim, unto the amulet,. Hum.|Om, Haim, unto the amulet, Hum.
7:5|Ora, Him|Om, Him
# chapter 8
8:2|should -be drawn|should be drawn
8:2|jvell|well
8:2|should thus' place|should thus place
8:2|O, Shiva|O Shiva
# chapter 9 (pages n45-n46)
# page n46: "Homa,*"
9:1|Putraka Homa thrice|Putraka Homa, thrice
9:2|pericarp 'and|pericarp and
# page n46 prints "there on"
9:2|meditating thereon|meditating there on
9:3|him in. front|him in front
9:3|should throw, flowers|should throw flowers
# chapter 10 (page n47)
10:1|Stkandilas|Sthandilas
10:3|moon,' Lakshmi|moon, Lakshmi
10:3|Durg&,|Durga,
10:3|-.Kashtrapala|Kashtrapala
# page n47 shows a gap inside "Mandal a"
10:3|the- Mandal a|the Mandala
10:4|tarn,|tam,
# chapter 11 (pages n47-n51)
11:1|the. bubble|the bubble
11:1|his bathing;|his bathing.
11:2|assignment af|assignment of
11:2|in tire middle|in the middle
11:3|to the hand ard|to the hand and
11:3|Jikha|Sikha
11:3|the Sikha and, amulet|the Sikha and amulet
11:3|entire-' body. Eyes "should|entire body. Eyes should
11:3|the Eight quarters|the eight quarters
11:4|lotuses, of|lotuses of
11:4|east &c,|east &c.,
11:4|Sudarshana;oa a|Sudarshana of a
11:4|assign- Shree|assign Shree
11:5|concl.shell|conch-shell
11:5|&c, should' be assigned He|&c., should be assigned. He
11:5|display Mudra|display Mudra.
11:6|Anjali ' (the|Anjali (the
11:11|Dfiam|Dham
11:11|the" forest flowers-.|the forest flowers.
11:13|say" I am|say "I am
# chapter 12 (pages n51-n54)
12:3|mantram" Yam|mantram "Yam
# page n52 prints "proverty" and "salutuation" (all OCRs)
12:6|unto worldliness. Om salutation unto prosperity.|unto worldliness. Om salutation unto proverty.
12:6|thelieart|the heart
12:6|Um salutation unto Shikha|Um salutuation unto Shikha
12:6|salutation '.unto|salutation unto
12:6|unto [the club|unto the club
12:7|Bh&m|Bham
12:7|-salutation|salutation
12:7|Qm unto dart|Om unto dart
12:7|-standard, citib,|standard, club,
12:11|OSubramanya|O Subramanya
12:12|Swaka|Swaha
12:13|then say]" Go|then say] "Go
# chapter 13 (pages n54-n55): footnote came into 13:2
13:2|taking up A mantram of invoking the various weapons and embellishments of Vishnu to one's help. thy sword|taking up thy sword
13:3|O tortoise,!|O tortoise,
# chapter 14
14:2|Tu'riya,|Turiya,
# chapter 15 (pages n57-n68 viewed)
15:3|(Dwarf),t Vasava|(Dwarf), Vasava
15:3|lotusnavelled|lotus-navelled
15:3|lotus-wafsted|lotus-waisted
15:3|iotuseyed|lotus-eyed
15:3|friend of all aiyi the|friend of all and the
15:4|He is. the master|He is the master
15:4|twice-born one.|twice-born ones.
15:5|He is ef a great|He is of a great
15:5|He, is fond|He is fond
15:8|He is the "best master|He is the best master
15:8|Srfankara, the. giver|Shankara, the giver
15:8|hcforgives|he forgives
15:12|Ddmodara|Damodara
15:13|He is, Pranava|He is Pranava
15:13|and flie universal|and the universal
15:13|He is rich", the|He is rich, the
15:13|and is the. organiser|and is the organiser
15:13|rfeisthe Kinnara|He is the Kinnara
# page n67: no period printed, but clearly a broken one
15:13|the dream itself He also|the dream itself. He also
15:13|vital, air|vital air
15:13|Pushkara and j the|Pushkara and the
# chapter 16
16:1|O Bolder|O holder
16:2|thought" I am Brahma|thought "I am Brahma
# page n69 prints "salutatation"
16:11|Om salutation unto Shani|Om salutatation unto Shani
# chapter 17 (pages n70-n71)
17:1|Avakani|Avahani
17:2|Danavast|Danavas
17:3|filled with 'reverence|filled with reverence
# chapter 18 (pages n72-n73)
18:1|Arohna|Archna
18:2|the'promise|the promise
18:2|stationed "on|stationed on
18:2|circumambulatiqp|circumambulation
18:3|&c, should be fanned With|&c., should be fanned with
18:3|Pranlyama|Pranayama
18:3|lotus-of|lotus of
18:3|the? altar|the altar
18:4|Evamf|Evam,
18:4|Brahma, Garuda,|Brahma, Gana,
18:4|others-.|others.
# chapter 19: the opening sentence of page n74 is missing from the current text
19:1|I shall first describe the places|Suta said:—I will now describe the Praneshwara rite of Garuda narrated by Shiva. I shall first describe the places
19:1|SPLIT|I shall first describe
19:1|if be is|if he is
19:1|Magha or Asbleshaf|Magha or Ashlesha
19:2|Venus" of|Venus of
19:6|Ytugaha|Yugaha
19:9|Hirim|Hrim
19:10|u, ti, a au|u, u, a au
# chapter 20 (pages n77-n79); page n77 prints "mantrans"
20:1|for purifying the mantra should|for purifying the mantrans should
20:1|Vijant.|Vijam.
20:7|then'assign|then assign
20:19|suppressed' Then|suppressed. Then
# chapter 22 (pages n79-n81)
22:1|"With the astra|With the astra
22:2|spring ling|sprinkling
22:3|inside if he|inside it he
# chapter 23 (pages n81-n84)
23:2|Hirmy|Hirm,
23:3|mantram" Salutation hhoushat."|mantram "Salutation bhoushat."
# page n82 prints "mantran" (all OCRs)
23:9|Som is the mantrams|Som is the mantran
23:11|bhuta-sudgbi|bhuta-suddhi
23:12|mantram" Salutation unto Shiva,"then|mantram "Salutation unto Shiva," then
23:12|mantram" Om, Houm|mantram "Om, Houm
23:12|the,sp irit|the spirit
23:12|saying" Thou|saying "Thou
23:12|thou art" the saviour|thou art the saviour
23:13|shouldjbe|should be
23:13|nature,"man|nature, man
23:14|meditate]" He who|meditate] "He who
# chapter 24
24:1|assignm ent|assignment
24:1|mantram" O Durga|mantram "O Durga
24:4|offer-tag|offering
# chapter 25: page n85 footnote mark and footnote came into 25:2
25:2|salutation. a These are the personifications of the terrific power of Shiva.|salutation.
# chapter 26
26:2|Mourn,|Moum,
26:4|-Hraim,|Hraim,
26:4|of i dreadful|of dreadful
26:4|Haim-,|Haim,
23:1|Sura said|Suta said
# chapter 27 (pages n87-n88)
27:1|O Chandini 5|O Chandini!
27:1|O Virathanarayani O Uma O thou|O Virathanarayani! O Uma! O thou
27:1|O Roudri I O|O Roudri! O
27:1|O Sukamundha O|O Sukamundha! O
27:1|O Mala.!|O Mala!
27:1|Ham, Ham Shavari|Ham, Ham! Shavari
27:1|Sarve Vinchamegha|Sarve! Vinchamegha
# chapter 28
28:1|Sljta said|Suta said
28:1|Ganga. with|Ganga with
28:2|man tram|mantram
28:3|Ifi the|In the
28:3|Jamravati|Jamvavati
# chapter 30 (pages n90-n93)
30:1|Sota said|Suta said
30:1|adora-' tion|adoration
30:2|the-weapon|the weapon
30:3|Shainkara|Shankara
# page n92 prints "Shrum"
30:7|Om, Shram, salutation unto Sikha|Om, Shrum, salutation unto Sikha
30:7|'Om, Shraim|Om, Shraim
30:7|"Om, salutation unto the club|Om, salutation unto the club
30:7|of [forest|of forest
30:7|Ona, salutationunto|Om, salutation unto
30:11|great Vishnu..|great Vishnu.
# chapter 31
31:2|Harisaid|Hari said
31:3|the'words|the words
31:7|thee,the|thee, the
31:7|flowers—-the|flowers—the
# pages n94: "saluta-/tation" prints salutatation
31:8|salutation unto the entire family of Achyuta|salutatation unto the entire family of Achyuta
31:8|'Om, salutation unto the Adhara|Om, salutation unto the Adhara
31:8|Offl,|Om,
31:8|Prarhl|Prarha
31:8|Jshana|Ishana
31:10|unto the Weapon.|unto the weapon.
31:10|carrier -and|carrier and
31:10|serpents,. his|serpents, his
31:10|htom,|hum,
31:10|trident, hum,. phat|trident, hum, phat
31:11|pa rapharnalia|parapharnalia
31:12|author of, creation|author of creation
31:12|again j unto the lord bf all|again unto the lord of all
31:12|world Who|world who
31:12|well-being bf all creatures, Who|well-being of all creatures, who
31:12|who' is Worthy of adorations|who is worthy of adoration
31:12|form aud whdf - gives|form and who gives
31:12|profit arid desire|profit and desire
31:13|should: meditate|should meditate
31:13|should i thus|should thus
31:13|O Shahkara, With|O Shankara, with
31:13|yeilding: emancipation|yeilding emancipation
31:13|Vishnu, Who reads|Vishnu, who reads
31:13|listen to it goes|listen to it, goes
31:13|region df|region of
# chapter 32 (pages n98-n102)
32:1|do "thou|do thou
32:2|thou of good vows.'|thou of good vows!
32:3|form Narayana. exists|form Narayana exists
32:5|auspicious:, adoration|auspicious adoration
32:5|prescription,. and|prescription and
32:6|a.baddha|a baddha
32:6|Anrv, -Kshroum,|Am, Kshroum,
32:6|a'thousand|a thousand
32:7|alljover|all over
32:8|offer ' raiment|offer raiment
32:8|the! name|the name
32:8|mantram 'and|mantram and
32:9|unto'.Sangkarshana|unto Sangkarshana
32:9|known in' the|known in the
32:10|This,is|This is
32:10|(Having chanted|Having chanted
32:10|Shahkara|Shankara
32:10|bffering|offering
32:10|all' his|all his
32:10|who. reads|who reads
32:10|adoration, of|adoration of
32:10|Vishnu. /(.|Vishnu.
# chapter 33 (pages n102-n103)
33:1|Rljdra said|Rudra said
33:1|Sudarsha'ftjj.-,-. -|Sudarshana.
33:2|deity,.listen|deity, listen
33:2|adore Hari And|adore Hari. And
33:3|Namas..|Namas.
33:3|shouldyneditate|should meditate
33:3|clband|club and
33:3|him,. O Meheshawara, Tvith|him, O Meheshawara, with
33:3|ingredients, Haying|ingredients. Having
33:3|freed,bf|freed of
33:4|Sudarshana,,ef ulgqnt.|Sudarshana, effulgent
33:4|all walked beings|all wicked beings
33:4|Suchafera|Suchakra
# chapter 34 (pages n103-n108)
34:2|listen y I|listen, I
34:9|lynbs|limbs
34:10|mantram]" Salutation|mantram] "Salutation
34:10|Maha-deva|Mahadeva
34:12|With mantram" Om, Kshm,|With mantram "Om, Ksham,
34:12|head,"he should adore-the head|head," he should adore the head
34:12|hair,"' he|hair," he
34:12|mail,"he|mail," he
# page n106 prints "mantam" (all OCRs)
34:12|With the mantram "Om, Kshoum|With the mantam "Om, Kshoum
# chapter 35 (page n108)
35:1|Kityana|Katyana
35:1|conch shell|conch-shell
# chapter 36 (pages n108-n110)
36:1|Vyarhriti By|Vyarhriti. By
36:1|mantram" Sayam|mantram "Sayam
36:1|as" Prata|as "Prata
36:1|Rik" Apohista" Jie|Rik "Apohista" he
36:1|mind and action Taking|mind and action. Taking
36:1|twelve times;|twelve times.
# chapter 37 (pages n110-n111)
37:1|mantram" Bhur|mantram "Bhur
37:2|urtto|unto
37:2|mantram" Bhur|mantram "Bhur
37:2|mantram" Swar"|mantram "Swar"
37:2|-all other|all other
37:2|sandal wood or gold recited|sandal wood or gold, recited
37:2|Ijved Oh Water|lived on water
# chapter 38 (pages n111-n114)
38:1|A. worshipper should adore Durga. in|A worshipper should adore Durga in
38:2|laughing aloud Kill Kill.|laughing aloud Kili Kili.
38:2|Rudra. Kill, Kili,|Rudra. Kili, Kili,
38:2|Jump! '|Jump!
38:2|thou Having all|thou having all
# page n113 prints "the up" (all OCRs); "woud", "Strke" printed
38:2|the tip and down|the up and down
38:2|'wound, woud|wound, woud
38:3|(honey and|honey and
38:3|and eight, Homas|and eight Homas
38:4|Jwentyeight|twenty-eight
# chapter 39 (pages n114-n116)
39:6|Om,. salutation|Om, salutation
39:9|should;adore|should adore
39:11|yellow-hued. preceptor|yellow-hued preceptor
39:13|mantram] ' Om|mantram] "Om
# chapter 40 (pages n116-n120); page n117 prints "sulutation", "worid"
40:2|said:-—|said:—
40:7|ham, salutation unto the preceptors|ham, sulutation unto the preceptors
40:7|Adhlra|Adhara
40:7|from the worlds.|from the worid.
40:7|President of learnings Om|President of learning. Om
40:8|tmto|unto
40:18|raiments ornaments|raiments, ornaments
40:18|[He 'should|[He should
40:18|washing feet water|washing feet, water
# chapter 42 (pages n120-n123)
42:1|full one-year|full one year
42:1|Ashadar Shravana|Ashada, Shravana
42:1|all-procure|all procure
42:1|Varna-. deva|Vamadeva
42:1|Tatpurusha. mantram|Tatpurusha mantram
42:1|Tantudevus|Tantudevas
42:1|Vanhi,. Brahma|Vanhi, Brahma
42:1|[the sacrificial thread|the sacrificial thread
# page n121 has an opening bracket before "the sacrificial" with no closing one: a speck, dropped
42:1|Gran-this|Granthis
42:1|Jaya,. Vijaya|Jaya, Vijaya
42:1|emblem' with|emblem with
42:1|self-i-the|self—the
42:2|image-of|image of
42:2|fruits-of|fruits of
42:2|Kavacha' mantram|Kavacha mantram
42:4|O king of gods. O|O king of gods, O
42:5|with Water|with water
42:5|then Vidya, Tattwa|then Vidya Tattwa
42:7|Shiva,.the|Shiva, the
# chapter 43 (pages n123-n126); "worsipper" and "sucess" printed
43:3|a worshipper should, place|a worsipper should place
43:3|AUshata|Akshata
43:8|ones, [tie should next say]"|ones. [He should next say] "
43:11|region of Vishnu,|region of Vishnu.
# chapter 45 (pages n128-n131)
45:1|said:—-As|said:—As
45:3|which is. of. three|which is of three
45:3|mark &i Srivatsa unto Hrishjkesha|mark of Srivatsa, unto Hrishikesha
45:3|(lotus-.navelled;)|(lotus-navelled)
45:3|bring here. Janarddsna with his cemch-sheik.discus|bring here Janarddana with his conch-shell, discus
45:3|lotusand conch-shelL|lotus and conch-shell.
45:4|conch-shelL|conch-shell.
45:5|of a. red|of a red
45:5|a;lotus. omits eastern|a lotus on its eastern
45:5|is lof a|is of a
45:5|of -the cavity|of the cavity
45:5|a j em|a jem
45:7|Laksbmj Narayana atone|Lakshmi Narayana stone
45:7|marks df four|marks of four
45:7|a:garland of -forest|a garland of forest
45:7|cow'-s|cow's
45:8|a. single -circular marie,|a single circular mark,
45:8|Punisottama|Purusottama
45:8|tlie|the
45:9|Karhandalu|Kamandalu
45:10|emancipat ion|emancipation
# chapter 46 (pages n131-n134)
46:1|corners." In|corners. In
46:1|thegodof|the god of
46:1|god 'of disease|god of disease
46:1|SPLIT|In the ninth room
46:4|worshipped' outside|worshipped outside
46:4|terrific-Visaged|terrific-visaged
46:5|extension, "multiplication|extension, multiplication
# chapter 47 (pages n134-n138)
47:2|twice-the|twice the
47:4|which-are|which are
47:4|that breadth." The|that breadth. The
47:6|which, should b& looked|which, should be looked
47:6|Euspaka|Puspaka
# chapter 48 (pages n138-n147); Kucha is printed with a cedilla c, so Kuca
48:1|Arghya as weir raiments|Arghya as well raiments
48:1|Then sandy procured|Then sand, procured
48:1|for 'attaining|for attaining
48:1|Nyagrodha,.|Nyagrodha,
48:1|cubits-in height|cubits in height
48:1|four sides-He|four sides. He
48:1|dark-blue,.|dark-blue,
48:2|mantram" Trataram Indra"|mantram "Trataram Indra"
48:2|Astnin|Asmin
48:2|blade of Ruga|blade of Kuca
48:2|Astra mantram.. Beginning|Astra mantram. Beginning
48:2|For making' good|For making good
48:2|mantram" Yoga, Yoga"|mantram "Yoga, Yoga"
48:2|Kuga blades|Kuca blades
48:2|mantram" Bhadra|mantram "Bhadra
48:2|Sarpi Then|Sarpi. Then
48:2|Agni-Jyotr"|Agni-Jyoti"
48:2|goddesses, vie.,|goddesses, viz.,
48:3|light) etc, and|light) etc., and
48:3|perfumed gam|perfumed gum
48:4|Srisukta,"along|Srisukta, along
# daggers after Adhyaryu and Bherundas were read as letters
48:4|Adhyaryuf|Adhyaryu
48:4|Bherundast|Bherundas
48:5|with Kuga grasses|with Kuca grasses
48:6|gods,.mantrams|gods, mantrams
48:6|and Nagas Sessamum|and Nagas. Sessamum
48:7|Atharvaveda|Atharva-Veda
48:9|little-distant|little distant
48:10|hundred ' oblations|hundred oblations
48:10|to th guardian|to the guardian
48:10|saying" Forgive"|saying "Forgive"
48:10|waist, 'fans|waist, fans
# chapter 49 (pages n147-n151)
49:3|practices!,|practices),
49:4|Jnana Sanyasinsf|Jnana Sanyasins
49:4|Bhoutika. Kshatra|Bhoutika, Kshatra
49:4|three-fold-Prathama|three-fold—Prathama
49:4|is Worked out|is worked out
49:5|wor ship|worship
49:5|speak' ing|speaking
49:5|amiability,—'these|amiability,—these
49:7|Niyamast are|Niyamas are
49:7|thinks" I am Brahma"|thinks "I am Brahma"
49:8|full' of|full of
# chapter 50
50:1|Jsrahma said|Brahma said
50:1|Brahma-muhurtat he|Brahma-muhurta he
50:1|poured through Kuga reeds|poured through Kuca reeds
50:2|through Kuga reeds|through Kuca reeds
50:3|Kuga grass|Kuca grass
50:3|learned, man|learned man
50:3|And be does not|And he does not
50:3|Sandhya,. the|Sandhya, the
50:3|to per form|to perform
50:3|the roost excellent|the most excellent
50:4|with bis face|with his face
50:4|controlled;his mind, be should|controlled his mind, he should
50:5|yields nfruit|yields no fruit
50:5|his prer ceptor|his preceptor
50:5|the Mantfarfrs,|the Mantrams,
50:5|the ' meaning|the meaning
50:5|the Vedangas For|the Vedangas. For
# cow-dung broken at line end; hyphenated elsewhere on the same page
50:5|cowdung should|cow-dung should
50:7|Mantram" flowpure water"|Mantram "flow pure water"
50:8|palmslfull|palms full
50:8|mountain i.e. the rising sun)|mountain (i.e. the rising sun)
50:8|existent,"or|existent," or
50:8|on Kuga grass|on Kuca grass
50:8|prayer 'Om,|prayer "Om,
50:8|libations ol water|libations of water
50:9|adore th deities|adore the deities
50:9|flowers afid other|flowers and other
50:9|Mantram" Thou art Vishnu"|Mantram "Thou art Vishnu"
50:9|art Vishnu,"perform|art Vishnu," perform
50:10|best of sacrifices should|best of sacrificers should
# page image n156: Bhiksha with long a
50:11|called Bhikshu|called Bhiksha
50:11|A 'guest|A guest
50:11|a'great|a great
50:11|He, who,. either|He, who, either
50:11|born as. a hog|born as a hog
50:12|For -abhortion|For abhortion
# chapter 51
51:1|given -away|given away
51:1|priests arid accepting|priests and accepting
51:1|Svattwik [v. one|Svattwik (v. one
51:2|on skiri of|on skin of
51:2|who makes, them|who makes them
51:2|month of. Vaishaka|month of Vaishaka
51:2|Dharma-rja-,|Dharma-raja,
51:2|he,.who desires|he, who desires
51:2|away. lands|away lands
51:2|handsoijtie|handsome
51:2|giver of. corns|giver of corns
51:2|objects ef the|objects of the
51:2|(lor his|(for his
# chapter 52
52:1|mountain;. or|mountain; or
52:1|up his life.'|up his life.
52:1|a sacred, shrine,|a sacred shrine,
52:1|all to-a Brahmana|all to a Brahmana
52:1|sin of Brahmanicide, The|sin of Brahmanicide. The
52:1|spirituous-liquor|spirituous liquor
52:1|religious, rites|religious rites
# chapter 53
53:1|Sota said|Suta said
# chapter 54
54:1|Hart said|Hari said
54:1|Dyuti-man,|Dyutiman,
# page image n165: printed lak
54:1|over a lac of|over a lak of
54:1|south, -while|south, while
54:1|in / all these|in all these
54:1|had'.nine sons|had nine sons
54:1|tiharata's son|Bharata's son
# chapter 55
55:1|Harl said|Hari said
55:1|of llavrita|of Ilavrita
55:1|Hiranwan varsha,|Hiranwanvarsha,
55:1|situate Kuru varsha|situate Kuruvarsha
55:1|trees. O. Rudra|trees. O Rudra
55:3|Mula-kas|Mulakas
55:3|are. known|are known
# chapter 56
56:1|king of die insular|king of the insular
56:3|Venu-man,|Venuman,
56:3|Pavitra,. Sammati|Pavitra, Sammati
56:4|mountains, were Krounch?|mountains were Krouncha,
# page n168 is faint here; OCR layers agree on the names
56:4|Dcavm, Mahasnaiia, T-undubhi and V-xn Ja.ikvan.|Devavrit, Mahashaila, Dundubhi and Pandarikavan.
56:4|Kumud-'V.ti,|Kumudvati,
56:5|the Insular continent|the insular continent
56:5|Kusumoda,. Samodarki|Kusumoda, Samodarki
56:5|Kumari,. Nalini|Kumari, Nalini
56:5|were-the seven|were the seven
56:6|Manosottara:|Manosottara.
56:6|all sides. was|all sides was
56:6|Lokaloka,. one|Lokaloka, one
56:6|extent-One|extent. One
56:6|darkness andi the|darkness and the
# chapter 57
57:1|Harl said|Hari said
57:1|of the-nether|of the nether
57:2|Vanhijyala,|Vanhijvala,
57:2|Ushnavichi, The sinners|Ushnavichi. The sinners
# chapter 58
58:1|position an the|position and the
58:1|sun ha& pine cars|sun has nine cars
58:1|plough, 6) bull|plough, O bull
58:1|Niyuta fi yojanas|Niyuta of yojanas
58:1|wheel/ where the wheel!|wheel), where the wheel
58:1|six jtfemis|six Nemis
58:1|second' Aksha|second Aksha
58:1|others/nave|others have
58:1|yugaz(cycle);|yuga (cycle);
58:1|Aksha, oa the car|Aksha, of the car
58:1|the cydte is|the cycle is
58:2|Samvrihaty Ushnic|Samvrihati, Ushnic
58:2|Anumlochar Shangkapala|Anumlocha, Shangkapala
58:2|Vishwa-' vasu|Vishwavasu
58:2|Angstf,|Angsu,
58:2|Jrnayu,|Urnayu,
58:2|Kamvaia,|Kamvala,
58:2|in the' solar|in the solar
58:2|month of Magna|month of Magha
58:2|Suryavarchcha-,|Suryavarchcha,
58:4|Anukarsha,t is|Anukarsha, is
58:4|lord 'of goblins|lord of goblins
# page images n171-n172: 58:5-58:7 are the footnote month table run over onto p151
58:5|*|
58:6|*|
58:7|*|
# reader B: chapters 59-100
# ch59, page images n173-n178
59:2|Hasta. Chitra|Hasta, Chitra
59:4|day ft the|day of the
59:4|sixth) and|sixth, and
59:5|downwards-,|downwards,
59:5|installing a-king|installing a king
59:5|fourth) sixth|fourth, sixth
59:6|three, stars|three stars
59:6|stars o( Vishaka|stars of Vishaka
59:7|A mritayoga|Amritayoga
59:7|'Rohini and|Rohini and
59:7|Chitra,. Mars|Chitra, Mars
59:7|(poisonous-combinations.)|(poisonous combinations.)
59:8|Dhanistha, Hastar Ashivini|Dhanistha, Hasta, Ashivini
59:8|if a mart|if a man
# ch60
60:1|produces-misery|produces misery
60:2|Cancer, ia of|Cancer, is of
60:2|Moon j Leo|Moon; Leo
60:2|Jupiter., When|Jupiter. When
# page n178 sets this sentence as its own paragraph
60:2|SPLIT|When there are two full-moon
60:4|is-doomed|is doomed
60:6|isjon|is on
# ch61, page n180-n181
61:2|Jvara. (decrepitude)|Jvara (decrepitude)
61:2|destined fruits."|destined fruits.
61:3|when irr the|when in the
61:3|to his-life;|to his life;
61:3|in the tenth,. he|in the tenth, he
61:6|and Taurus' and|and Taurus and
# ch62, page n182
62:1|Sun is m Aries|Sun is in Aries
62:1|when I ibni, she|when, in Libra, she
62:1|The Rash is Libra|The Rashis Libra
62:1|T.Se installation|The installation
62:2|Nan da. O buil-emb!emed|Nanda. O bull-emblemed
62:2|Tiie eigth|The eigth
62:2|call Riicta.|call Rikta.
62:4|habiliments 'and|habiliments and
# ch63, page n184
63:3|become -kings.|become kings.
63:3|three. tines on|three lines on
63:3|On-e, who|One, who
63:3|brolceh lines|broken lines
63:3|happy -recipient|happy recipient
# ch64, page n185
64:1|unfortunate. in|unfortunate in
64:1|minister ta her|minister to her
# ch65, page images n187-n195
65:4|organ, fives long|organ, lives long
65:4|happy; where there|happy; when there
65:4|when they/ are|when they are
65:6|either With or|either with or
65:6|remains oft an|remains on an
65:6|a rnan obtains|a man obtains
65:11|tend totvarfis the|tend towards the
65:17|who iave hands|who have hands
65:17|That?ilce a tiger|That like a tiger
65:17|uneven finger,|uneven fingers,
65:18|has Jong knots|has long knots
65:19|tail of.a fish|tail of a fish
65:19|on the, palms|on the palms
65:19|the palm, of an|the palm of an
65:21|spare chip|spare chin
65:21|of fife,|of life,
65:22|The -misers|The misers
65:22|small 'nostrils|small nostrils
65:23|like -the petals|like the petals
65:25|are: addicted|are addicted
65:25|dry un-perspiring|dry unperspiring
65:26|Four, lines|Four lines
65:26|the Fines extend|the lines extend
65:26|thirty years-.|thirty years.
65:27|royalty,. auspiciousness|royalty, auspiciousness
65:27|A, pitcher-like|A pitcher-like
65:28|of Sesh,. is|of flesh, is
65:28|these-three should|these three should
65:28|nails corners of|nails, corners of
65:29|her [as a wife becomes|her [as a wife] becomes
65:29|Wellformed ankle|Well-formed ankle
65:29|unperspirirag palms|unperspiring palms
65:29|Event and pointed|Even and pointed
65:29|are most auspicious Red|are most auspicious. Red
65:29|Eyes-like blue|Eyes like blue
65:29|Well-formed bead|Well-formed head
65:29|marks-in women|marks in women
65:29|are. the signs|are the signs
65:29|; "and if it is short.'it|; and if it is short it
65:30|if it i& tough|if it is tough
65:31|characteristic, marks|characteristic marks
# ch66
66:2|Pradyumna,,then|Pradyumna, then
66:4|Hema-lam va|Hemalamva
66:4|Suraati,|Sumati,
66:5|letter of' the name|letter of the name
66:5|the. various Tithis|the various Tithis
66:6|is" Om, Kshoum|is "Om, Kshoum
66:4|Keelakat Soumya|Keelaka, Soumya
# ch67, page images n198-n201
67:1|-Earth,|Earth,
67:1|left nostril Rites|left nostril. Rites
67:1|breath-Wind Would blow|breath-wind would blow
67:1|domi nant|dominant
67:2|Ida or' the left|Ida or the left
67:2|effulgent With the|effulgent with the
67:2|destruction.( Rudra )|destruction ( Rudra )
67:2|within ft the|within it the
67:3|taking In of|taking in of
67:3|it out, Is done|it out, is done
67:4|harmful Incantations|harmful incantations
67:4|lodged In the|lodged in the
67:4|to "a distant|to a distant
# n200 prints "assendency"
67:4|the ascendency of the Pingala|the assendency of the Pingala
67:5|to. indicate|to indicate
67:6|(mobile:) the Stbira|(mobile) the Sthira
67:7|hold-up his-face,|hold up his face,
67:7|putting:- his|putting his
# n201 prints "predominence" here
67:7|The predominance of the earth|The predominence of the earth
67:7|stuffing; the|stuffing the
67:8|pacif cation|pacification
# ch68, page images n201-n207
68:1|There livedjn ancient|There lived in ancient
68:5|found in- Koshala|found in Koshala
68:5|in the. country|in the country
# n204 prints "to ther riespective"
68:6|to the friespective|to ther riespective
68:7|white Crystal,|white crystal,
68:7|do Well to|do well to
68:7|a -newly Washed|a newly washed
68:8|shade or Colour,|shade or colour,
68:8|A diamond [should|A diamond should
68:8|unmitigated evil-A diamond|unmitigated evil. A diamond
# n204 new paragraph here
68:8|SPLIT|A diamond with one of its angles
68:8|would. certainly being hosts|would certainly bring hosts
# n205 fraction glyphs (fifth denominator has a broken zero)
68:10|i,, T, TT,,l or T should|1/3, 1/6, 1/10, 1/15, 1/80 or 1/100 should
68:10|would be foufid|would be found
68:10|standard of Another|standard of another
68:10|water ite test),|water in test,
68:12|cr iterion|criterion
68:12|immortal god.|immortal gods.
68:13|liege subjects-.|liege subjects.
# ch69, page images n207-n212
69:1|Pearls-are found|Pearls are found
69:1|found Jn the|found in the
69:4|a rate good|a rare good
69:5|the sky,,|the sky,
69:5|the time„ when|the time, when
69:5|pro tection|protection
69:6|oceans: containing|oceans containing
69:6|to. be the|to be the
69:7|beams. of|beams of
69:8|other. properties|other properties
69:11|pearls to the Kupya|pearls of the Kupya
69:12|tire pearl|the pearl
69:12|a] covered|a covered
69:13|This Is what|This is what
# n212 prints "possesor"
69:14|the possessor of a pearl|the possesor of a pearl
# ch70, page images n212-n216
70:1|The sun. god|The sun-god
70:1|pool of Lanka)|pool of Lanka,
70:1|(Nodes), The|(Nodes). The
70:2|Padmaragaa|Padmaragas
70:2|human blood, While|human blood, while
70:3|red ®f the|red of the
70:3|plant, While|plant, while
70:3|Utpala htfwers,|Utpala flowers,
70:3|bright ness|brightness
70:3|The -colour|The colour
70:3|brilliancy;|brilliancy.
70:4|fetches,' an|fetches an
70:4|lower price Brilliancy|lower price. Brilliancy
70:5|to be Stained|to be stained
70:5|or tough, dull|or rough, dull
70:5|condemnable soft,|condemnable sort,
# n215 prints "redish"
70:6|a reddish or|a redish or
70:6|or. discoloured-light|or discoloured light
# ch71, page images n216-n219
71:2|that country) was|that country was
71:2|inland sea, hut he|inland sea, but he
71:2|in a. fit|in a fit
71:3|with a, hue that; marks, the|with a hue that marks the
71:3|good luck to, its|good luck to its
71:4|Poison., secreted|Poison, secreted
71:4|great v serpent,|great serpent,
71:4|incantations, is. neutralised|incantations, is neutralised
71:5|stuffed with, powders|stuffed with powders
71:5|through its. body|through its body
71:5|and shoots, forth|and shoots forth
71:5|flash of. lightning|flash of lightning
71:5|possessed si the|possessed of the
71:8|protective incantiohs,|protective incantions,
# ch72
72:1|hue that comes, upon|hue that comes upon
72:3|who burns It,|who burns it,
72:4|(lapis-Iazuli)|(lapis-lazuli)
72:4|An IndraNila which|An Indra-Nila which
72:5|weights of Indra-Nila,|weights of Indra-Nila.
# ch73, page images n221-n223
73:3|feathers of tjie wings|feathers of the wings
73:4|A Vaiduryya,.belonging|A Vaiduryya, belonging
73:4|easilyjmistaken|easily mistaken
73:5|should bejcompared|should be compared
73:5|price of a. Vaiduryaya|price of a Vaiduryaya
73:5|losing' nothing|losing nothing
73:5|in course' of|in course of
73:5|metal, of" found|metal, or found
73:5|Sa-mateta or ire a|Samateta or in a
73:5|that ofan ordinary|that of an ordinary
# ch74
74:1|A topaz' possessed|A topaz possessed
74:1|a woman,.and|a woman, and
# ch75-78, page images n224-n228
75:5|masters of 'untold|masters of untold
76:3|life.The wild|life. The wild
77:2|the Gunja a kind|the Gunja ( a kind
78:1|Sltta said|Suta said
78:1|the eofrtf plexion|the complexion
78:1|uniform elevation: and|uniform elevation and
78:2|number' of servants of Its|number of servants of its
# ch81, page images n230-n233
81:1|Suta said:—-Now|Suta said:—Now
81:2|soul Or to|soul or to
81:2|the case may be-, in|the case may be, in
81:2|god Soninath|god Somnath
81:3|Mayaipuri|Mayapuri
81:3|Setubaridham|Setubandham
81:5|the Vipasha,. the|the Vipasha, the
81:5|rivers Shona,. Mahanada|rivers Shona, Mahanada
81:5|or of, the Sun-god;|or of the Sun-god.
81:6|done-within|done within
81:7|the god' Hari|the god Hari
81:7|Madhusud'ana|Madhusudana
81:7|should he deemed|should be deemed
81:7|SPLIT|The Maha (supreme) Vishnu
81:9|spiritual existence, Men|spiritual existence. Men
81:9|SPLIT|Men who make
81:10|and acta of|and acts of
81:10|obse-. quious cakes to, one's, departed|obsequious cakes to one's departed
81:11|sacred to. the god|sacred to the god
81:11|river Taj the|river Tapi, the
81:11|sacred, hill|sacred hill
81:11|Malia-. Lakshmi|Maha-Lakshmi
81:11|flowing sacred; streamlet|flowing sacred streamlet
81:11|western. Ghauts|western Ghauts
81:11|shrines,acred to, the deities Ekavira. and; Sureshvari|shrines sacred to the deities Ekavira and Sureshvari
81:11|Ganga-Dvarat Kushavarta|Ganga-Dvara, Kushavarta
81:11|Vindhya.ka and, the Nil-Parvarta|Vindhyaka and the Nil-Parvarta
81:11|human, life|human life
81:12|Bramha. first beared, of aH these|Bramha first heared of all these
81:12|the god, Hari|the god Hari
81:12|characters to. Vyasa„ Daksha and to, the|characters to Vyasa, Daksha and to the
81:12|Q Bramhan|O Bramhan
81:12|region of B.ramha|region of Bramha
81:12|sequel fo that sacred; topic|sequel to that sacred topic.
# ch82, page images n233-n236
82:1|Brahma -—Hear|Brahma:—Hear
82:1|briefly dis-. course|briefly discourse
82:2|impends jng fall|impending fall
82:3|for his own Use|for his own use
82:4|sanctified regains|sanctified remains
82:5|"Now then,"said|"Now then," said
82:6|grandfather af the|grandfather of the
82:8|departed, forefathers|departed forefathers
82:9|of to the drinking|or to the drinking
81:1|Harid-Vara|Haridvara
81:1|definite desire are|definite desire, are
81:1|to Witness its|to witness its
81:2|the Village of|the village of
# ch83, page images n236-n246
83:1|area of a cross and|area of a crosha and
83:1|Gaya-Shirah lit., the head. of Gaya)|Gaya-Shirah (lit., the head of Gaya)
83:1|debts dug by|debts due by
83:1|particular sage' or|particular sage or
83:2|by Witnessing the|by witnessing the
83:2|Rudra Kaleshvara arid|Rudra, Kaleshvara and
83:2|at Gaya, A man|at Gaya, a man
83:2|the divine' image|the divine image
83:3|humble arid contrite|humble and contrite
83:3|deity arid devoutly|deity and devoutly
83:4|and Kariakarka in|and Kanakarka in
83:4|spirit-of devotion|spirit of devotion
83:4|goddess Savitri,' a|goddess Savitri, a
83:5|mace-playing. God|mace-playing God
83:5|which he. had|which he had
83:6|Munda-Prishtha, aman is|Munda-Prishtha, a man is
83:11|of his' daily|of his daily
83:12|Brahma- Yoni|Brahma-Yoni
83:12|that I have-come|that I have come
83:12|the Liberation of my departed manes."'|the liberation of my departed manes."
83:13|their Liberation, from|their liberation from
83:13|man who. performs|man who performs
83:13|SvapusMa|Svapushta
83:13|Mundapristha,. Leads Ms departed|Mundapristha, leads his departed
83:14|the t;od Janarddana|the god Janarddana
83:14|and make roe an|and make me an
83:14|all bis departed|all his departed
83:15|Dharma Prisbtba|Dharma Prishtha
83:15|DharmaranyanT, Dhenukaranyami|Dharmaranyam, Dhenukaranyam
83:19|Aravinda arid Krounchapada|Aravinda and Krounchapada
83:21|any of, the seven|any of the seven
83:21|is supposed, to|is supposed to
83:25|The Bramhanas. on|The Bramhanas on
83:26|acquire the" merit|acquire the merit
83:27|god, -ensures|god, ensures
# ch84, page images n246-n251
84:1|journey) circumb'ulate his native, village|journey, circumbulate his native village
84:1|an anchorite) take|an anchorite, take
84:1|go on his way) refraining|go on his way, refraining
84:1|shrines) except|shrines, except
84:1|its performance) which|its performance, which
84:1|to,his manes|to his manes
84:1|a vow. of|a vow of
84:3|celestial' grandfather|celestial grandfather
84:3|Phalgu, ' as well|Phalgu, as well
84:4|Dharmaranyam: ranks|Dharmaranyam ranks
84:4|Vajapeya' sacrifice|Vajapeya sacrifice
84:4|libations 'of|libations of
84:8|life and ' its|life and its
84:8|covered aver with|covered over with
84:8|cakes, to. be|cakes, to be
84:8|should he made|should be made
84:9|rise to, heaven if doomed to, the tortures, of bell,|rise to heaven if doomed to the tortures of hell,
84:10|celestial' grandfather|celestial grandfather
84:10|Vrishoksarga|Vrishot-sarga
84:12|child named Vishata.|child named Vishala.
84:12|misery and waiting.|misery and wailing.
84:12|immortal gods.'|immortal gods."
84:13|sovereignty or earth|sovereignty on earth
84:14|obsequious-cake|obsequious cake
84:14|great great grandmother,' or|great great grandmother, or
# ch85, page images n251-n254
85:1|born in myfamily|born in my family
85:1|or bad been consigned|or had been consigned
85:1|re-births,"arid through the Workings|re-births, and through the workings
85:1|thing of farest impossibility, May|thing of rarest impossibility. May
85:1|who Were friends|who were friends
85:1|life, of had been|life, or had been
85:1|existence, of of those|existence, or of those
85:1|not elated to frife in that Capacity|not related to me in that capacity
85:1|be Staying|be staying
85:1|taken theif birth|taken their birth
85:1|preceptors, of father-in-law or any Other|preceptors, or father-in-law or any other
85:1|in life, of who had died|in life, or who had died
85:1|life, Whether they are any way related -to me of not|life, whether they are any way related to me or not
85:1|in the Womb|in the womb
85:1|know them of not|know them or not
85:1|emancipa tion|emancipation
85:1|threefold debt|three-fold debt
85:2|to-the Dharmaranyam|to the Dharmaranyam
# ch86, page images n254-n258
86:2|rriacebearirtg|mace-bearing
86:2|Vatnana|Vamana
86:2|son of Dasaratha Krishna|son of Dasaratha), Krishna
86:2|ornaments-,|ornaments,
86:4|over all. impediments|over all impediments
# ch87, page images n258-n264
87:1|of the-gods|of the gods
87:2|Rishabha Nichala|Rishabha, Nichala
87:2|Purukrit- 1=ara|Purukritsara
87:2|and -restored|and restored
87:3|Mahataiaha,|Mahatsaha,
87:3|Sutapf and|Sutapa and
87:3|sons oa Outtama|sons of Outtama
87:3|and the. Hod Hari|and the God Hari
87:3|enemy of the gods. '|enemy of the gods.
87:4|suzerainty x)f heaven|suzerainty of heaven
87:4|killed by" Hari|killed by Hari
87:5|Shuchi,, Dridhavrata|Shuchi, Dridhavrata
87:6|Havishmatia,|Havishmana,
87:6|Sahishna,|Sahishnu,
87:7|Vaivasvata Maim|Vaivasvata Manu
87:7|The "wind gods|The wind gods
87:7|ten yishvedevas|ten Vishvedevas
87:8|Arva-vira,|Arvavira,
87:8|Galava,. Diptimana|Galava, Diptimana
87:8|Su-tapas|Sutapas
87:9|world, Iheir names|world, their names
87:9|lord "of the|lord of the
87:10|Bhurishrehya,|Bhurishrenya,
87:10|Bhuridyumrta,|Bhuridyumna,
87:10|Havishihan,|Havishman,
87:10|of the Celestials|of the celestials
87:10|him With one|him with one
87:10|mace-Weapon.|mace-weapon.
87:11|clanships, Such as|clanships, such as
87:11|Ramagamas|Kamagamas
87:11|Nirmarias|Nirmanas
87:12|of the world, They|of the world. They
87:12|Mitra vana|Mitravana
87:12|Tapofflurtf,|Tapomurti,
87:12|Kohitas, ' etc.|Rohitas, etc.
87:13|advent In that|advent in that
87:13|tttirltlmana,|Dhritimana,
87:13|Nishanipa, NIrutsaka|Nisharupa, Nirutsaka
87:13|divided Into|divided into
87:14|Darlabha.|Durlabha.
87:14|Pavittas,|Pavitras,
87:15|Ayur- Vedas|Ayur-Vedas
# ch88, page images n264-n267
88:2|gods andone's departed|gods and one's departed
88:2|uttering the' Svaha|uttering the Svaha
88:2|thou hast' been|thou hast been
88:2|of the" sonless|of the "sonless
88:3|a man in-the world|a man in the world
# page n265 prints "desisted me from"
88:3|heretefore desisted from|heretefore desisted me from
88:5|any charge-oa neglect|any charge of neglect
88:5|whole Life would|whole life would
88:7|into the kwer regions;|into the lower regions;
88:7|blown out 'by|blown out by
88:7|The "holy sage|The holy sage
# ch89, page images n267-n276
89:1|Having again' requested|Having again requested
89:1|as follows:—." Where cart I|as follows:—"Where can I
89:1|self irt the next World?"|self in the next world?"
89:3|wished-for, boon|wished-for boon
89:4|your Manes bad enjoined|your Manes had enjoined
89:4|duly pro pitiated,|duly propitiated,
89:5|Markandeya said;—|Markandeya said:—
89:5|with bis head|with his head
89:5|humble and contrite) he|humble and contrite, he
89:6|heaven-boms|heaven-borns
89:6|great sageswho|great sages who
89:6|beatitude,'and|beatitude, and
89:6|worshipped iri this|worshipped in this
89:6|who are worship-ped|who are worshipped
89:6|make Obeisance|make obeisance
89:7|thought and Contemplation|thought and contemplation
89:7|summum bonuiri|summum bonum
89:7|from pair! arid miseries|from pain and miseries
89:8|wished-'for|wished-for
89:9|members of. the|members of the
89:9|Divine Sonraplant,|Divine Soma-plant,
89:10|divine 'order,|divine order,
89:10|and the Mandalas.|and the Mahavalas.
89:12|I make, obeisance|I make obeisance
89:14|O Ruchi,.who|O Ruchi, who
89:14|your old aer,|your old age,
89:14|A. recitation|A recitation
89:14|as to its procedure,|as to its precedure,
# ch90, page n276-n277
90:1|slender-wafsted|slender-waisted
# ch91, page images n277-n279
91:1|Suta said:—-The|Suta said:—The
91:1|as Svayambhuvsia, etc,|as Svayambhuvas, etc,
91:1|and prayer, etc;, recite|and prayer, etc., recite
91:1|upon Mis eternal|upon His eternal
91:1|sky does Hot constitute|sky does not constitute
91:1|attributes Which characterise|attributes which characterise
91:1|second or Companion,|second or companion,
91:1|(Sattva; and|(Sattva) and
91:1|His eternal' Self|His eternal Self
91:1|tiameless, and|nameless, and
91:1|(Turiya'.|(Turiya).
91:1|experience of" I am He"|experience of "I am He"
91:2|thought-mould of" I am He,"a man|thought-mould of "I am He," a man
# ch92, page images n279-n281
92:1|wielder r lotus|wielder of lotus
92:2|million-of suns|million of suns
92:2|alternative, trr god|alternative, the god
92:2|of light, "and|of light, and
92:2|calmness'of|calmness of
92:3|etc., [of celestial|etc., of celestial
92:5|towards-all|towards all
92:5|originator of the the|regenator of the the
92:5|thethreefold|the threefold
92:7|"I am Vas'udeva,|"I am Vasudeva,
92:7|supreme soul,"should|supreme soul," should
# ch93, pages n281-n283
93:1|said r—|said:—
93:1|days'of|days of
93:3|Parashara,'|Parashara,
93:4|sympathy, carries, the|sympathy, carries the
93:5|the tw ice-born|the twice-born
93:5|hymns and! verses|hymns and verses
93:6|Garbhadhanam lit.,|Garbhadhanam (lit.,
93:6|Sisartta|Sisanta
# ch94, pages n283-n287
94:5|by saying" I am That."|by saying "I am That."
94:9|his precep tor.|his preceptor.
94:10|holy thread) has|holy thread, has
94:10|spiritual degeneration:|spiritual degeneration.
94:10|called a Vratyd) the|called a Vratya, the
94:10|twenty, Or twenty-four|twenty, or twenty-four
94:11|Mounji, 'or|Mounji, or
94:11|mother's womb|mother's womb.
94:12|should be' recited|should be recited
94:12|the Sarrian,|the Saman,
94:12|similar libations, The|similar libations. The
94:12|making 'the gift|making the gift
94:13|his-absence,|his absence,
94:13|sacred fire'.|sacred fire.
# ch95, pages n287-n292
95:1|Yajnavalrya said|Yajnavalkya said
95:1|describe the" duties|describe the duties
95:1|to the' same|to the same
95:2|on her person., A|on her person. A
# page n288 starts a paragraph here
95:2|SPLIT|A Brahmana is at liberty
95:3|injunction" Live|injunction "Live
95:3|householder,"to one|householder," to one
95:6|in - marriage|in marriage
95:6|should ' be given|should be given
95:7|or a Saplnda|or a Sapinda
95:8|wilfully brings; about|wilfully brings about
95:8|purifying her-, self|purifying herself
95:10|perfect harmony.; and|perfect harmony; and
95:11|the commander of|the commands of
# n291 prints "after the the catamanial"
95:12|the catamenial|the catamanial
95:12|any provision for|any propulsion for
95:13|and ornaments, A woman|and ornaments. A woman
95:15|friends artd relations|friends and relations
# ch96, pages n292-n301
96:1|the nantes of|the names of
96:1|of clandestine intercourse|of clandestime intercourse
96:2|him oft Vaishya|him on Vaishya
96:3|Kshatriya father' is|Kshatriya father is
96:3|a Chandakj the|a Chandala, the
96:3|Vaishya father; is called a Magadha|Vaishya father, is called a Magadha
96:3|Kshetrabarria.|Kshetrabama.
96:3|a Ayag'ava.|a Ayogava.
96:3|Mahishya father'; is|Mahishya father, is
96:3|Shudra mothers; or the Contrary (Pratilorriaja|Shudra mothers, or the contrary (Pratilomaja
96:3|rites or knowledge|rites or knowledge.
96:4|all Other social|all other social
96:5|Sandhya (worship.|Sandhya (worship).
96:6|cooked food lit, rice)|cooked food (lit., rice)
96:7|A,(twiceborn) householder|A (twice-born) householder
96:7|performed ±he rite|performed the rite
96:9|Amritjkaranam|Amritikaranam
96:9|andishall partake of;the|and shall partake of the
96:9|from the vow of|from the view of
96:10|long pedestrian journey|long pedestrial journey
96:11|(Arta-Riti)r and|(Arta-Riti), and
96:11|load-carrier -briskly|load-carrier briskly
96:12|practice of charities., teaching|practice of charities, teaching
96:12|twice-" born|twice-born
96:13|should-earn|should earn
96:14|boiled, rice, not|boiled rice, not
96:15|Chaturmashyam., in|Chaturmashyam, in
96:15|grains frorii the|grains from the
96:17|a 'river-bed|a river-bed
96:17|is "forbidden|is forbidden
96:17|pass urhve while|pass urine while
96:17|any -excreted|any excreted
96:17|glare df fire|glare of fire
96:17|blazing "fire|blazing fire
96:17|one's own -hands|one's own hands
96:19|a tree. or a hill|a tree or a hill
96:19|be regarded, as contingent|be regarded as contingent
96:19|as Limited by|as limited by
96:20|a,snake,|a snake,
96:20|from a.distance as, impure|from a distance as impure
96:20|act approved, of|act approved of
96:20|guests (/it: chance-comers|guests (lit: chance-comers
96:21|musician lit: lute-player)|musician (lit: lute-player)
96:23|Kurura; Bhasa|Kurura, Bhasa
96:23|Shuka,—-may|Shuka,—may
96:23|after death, -as there|after death, as there
96:23|condition 'et his "never|condition of his never
# ch97, pages n301-n302
97:1|Valjftavalkva said:- -O|Yajnavalkya said:—O
97:1|means bf cleansing|means of cleansing
97:1|stones, -as -well as|stones, as well as
97:1|with Water. A spoon, -or|with water. A spoon, or
97:1|maybe made pure|may be made pure
97:1|in hot Water.|in hot water.
97:1|may be madepure|may be made pure
97:1|mad of sheep's|made of sheep's
# chapter 98
98:1|even anting the|even among the
98:3|The horn: cases|The horn cases
98:3|sound and' healthy|sound and healthy
98:4|merit of njafciftg the gift ©f|merit of making the gift of
98:4|a man. is translated|a man is translated
98:4|even by tfye gods|even by the gods
# chapter 99
99:2|month of Bhdra)|month of Bhadra)
99:3|rules of Brahmanjsm,|rules of Brahmanism,
99:3|ungodly lit.,|ungodly (lit.,
99:4|officiating at the ceremony, would|officiating at the ceremoney, would
99:4|reciting the" Shannodevi" etc.|reciting the "Shannodevi" etc.
99:4|beginning with" Yavosi" etc.|beginning with "Yavosi" etc.
99:4|running as" Ayantu|running as "Ayantu
99:5|running as" Pitribhyoh|running as "Pitribhyoh
99:5|Karishye,"etc.,|Karishye," etc.,
99:5|Madhuvata, etc.,' should|Madhuvata, etc., should
99:5|Yathasukbam|Yathasukham
99:6|any other, sacred|any other sacred
99:6|Madhu Vata ritayate" (may|Madhu Vata ritayate (may
99:6|reciting the" Om, Triptah Stha"|reciting the "Om, Triptah Stha"
99:6|at the time. ' Oblations|at the time. Oblations
99:7|the term" Svasti"|the term "Svasti"
99:7|Brah-! manas|Brahmanas
99:7|running as" Svadham|running as "Svadham
99:7|uttering" Vachyatam"|uttering "Vachyatam"
99:7|reciting" Pitribhyah Sradhochatyam,"and|reciting "Pitribhyah Svadhochatyam," and
99:7|Mantra "Ora, Ashta|Mantra "Om, Ashta
99:7|running as" Vishvedevah|running as "Vishvedevah
99:7|the Vishv6devas|the Vishvedevas
99:7|with" Dataro|with "Dataro
99:7|running as" VajeY'" Vaje,"etc.|running as "Vaje," "Vaje," etc.
99:7|Argh.-i-sprinkled|Argha-sprinkled
# 99:7 page prints "circumbulate" and "resdiue"
99:7|He should circumambulate|He should circumbulate
99:7|take the residue|take the resdiue
99:8|the term" Nandimukha"|the term "Nandimukha"
99:8|ap-endedto|appended to
99:9|and tha Pavitras|and the Pavitras
99:9|invocation and" Agnoukaranam"|invocation and "Agnoukaranam"
99:9|saying" Upatishtat&m"|saying "Upatishtatam"
99:9|"Abhiramyatam,"whereupon|"Abhiramyatam," whereupon
# 99:10 page prints "(departed mane for", not "(departed soul) name for"
99:10|(departed soul) name for|(departed mane for
99:10|with" Ya Samana,"etc.,|with "Ya Samana," etc.,
99:11|in the vent of|in the event of
# 99:11 page prints "ceremny"
99:11|ceremony performed with Havishya|ceremny performed with Havishya
99:11|jporridge|porridge
99:12|Pretapalcsha|Pretapaksha
99:12|coner upon him|confer upon him
# chapter 100
100:1|Yajjnavalkya|Yajnavalkya
100:2|Holy Siges|Holy Sages
100:2|(obei-' sance)|(obeisance)
100:2|ceremony. The blades|ceremony. Then blades
100:2|goddess Amviea|goddess Amvica
100:2|the o-oddess|the goddess
# reader C: chapters 101-145
101:1|prosperity arid|prosperity and
101:3|should he worshipped|should be worshipped
# page n314 and throughout: space outside the quote marks
101:3|as" Akrishnnaa Rajasa,"should|as "Akrishnnaa Rajasa," should
101:3|with" Imam Deva,"etc.,|with "Imam Deva," etc.,
101:3|as" Agnimurdha,"etc.,|as "Agnimurdha," etc.,
101:3|with" Udbudhyasva,"etc.|with "Udbudhyasva," etc.
101:3|as" Vrihaspati,"etc.,|as "Vrihaspati," etc.,
101:3|"Anyat,"etc.,|"Anyat," etc.,
101:3|as" Shannodevi,"etc.,|as "Shannodevi," etc.,
101:3|as" Kayayana" etc., and" Kranvana|as "Kayayana" etc., and "Kranvana
# page n315
102:2|vis.,|viz.,
102:2|amidst the fifes|amidst the fires
103:2|Dakshin.ika|Dakshinika
103:2|in a. village|in a village
103:2|hospita- 'ity|hospitality
# page n316 prints "The soul"; "Ajnavalkya" (no Y) is as printed
104:1|The Soul of a sinner|The soul of a sinner
104:1|necessitated' to|necessitated to
104:1|bodies-of|bodies of
105:1|Yajnavalkva|Yajnavalkya
105:1|should, be jperformed|should be performed
# page n318: Maha-Rouravam, Tamisram, Andha Tamisram (accents)
105:1|Mahd-Rouravam, Ta'misram,|Maha-Rouravam, Tamisram,
105:1|Andha Timisram|Andha Tamisram
105:1|exhala tions|exhalations
105:3|of A Brahrnana,|of a Brahmana,
105:3|by a Brahrnana,|by a Brahmana,
105:4|performing tfoe|performing the
105:5|killer of a Brahrnana|killer of a Brahmana
105:5|diet, tacking|diet, taking
105:5|as" Somebhyo Svaha,"or|as "Somebhyo Svaha," or
105:6|sacrifice, maybe atoned|sacrifice, may be atoned
105:6|AH the Brahmanical|All the Brahmanical
105:6|motive;for|motive for
105:6|Panchagavyam lit.,|Panchagavyam (lit.,
105:6|making" the gift|making the gift
# page n322: new paragraph
105:6|SPLIT|The sin, which is attached to the killing of a Kshatriya (a member
105:7|a "single ox|a single ox
105:7|or in decent language|or indecent language
105:7|expiated; by|expiated by
105:7|Brahmacharin. (|Brahmacharin (
105:7|A maa while|A man while
105:7|atoned far by|atoned for by
105:7|at a. Brahmana' shall|at a Brahmana shall
105:8|shunned from, a|shunned from a
105:8|the" Aghamarshana Shuktam"|the "Aghamarshana Shuktam"
105:8|as" Obeisance to Soma,"observing|as "Obeisance to Soma," observing
105:8|sacred to' the|sacred to the
# page n324
105:8|Rudridhyiya|Rudradhyaya
105:8|m.-iy|may
105:8|the" Sahasra Shirsha"|the "Sahasra Shirsha"
105:9|dasily|daily
105:9|Gavatrl|Gayatri
105:9|con tentment|contentment
105:9|a Rrichchha|a Krichchha
105:9|live oh a|live on a
# page n325: Maha-Santapanam, In, Tulapurusha
105:9|Maha-Santipanam Vratam. Irt a|Maha-Santapanam Vratam. In a
105:9|Tuldpurusha|Tulapurusha
# page n326-327: Udaka-kriya (accent), hyphenated words
106:1|Udaka-kriyd|Udaka-kriya
106:1|re citing|reciting
106:1|Udaka-kriyi,|Udaka-kriya,
106:1|while tne mere|while the mere
106:1|con. sidered|considered
# broken closing parenthesis after "first"
106:2|by the first I the period|by the first) the period
106:2|Kshatriya or, of|Kshatriya or of
# page n329
106:3|male in it or|male infant or
106:3|political revolution or|political revolution, or
106:4|king oa the|king of the
# page n330
107:1|law of-the|law of the
107:1|birthlessones|birthless ones
107:1|S'rutis, lit.,|S'rutis, (lit.,
107:1|for th° redemption|for the redemption
107:1|of 'evil|of evil
107:1|preceding one=|preceding ones.
107:1|rites of Sandhyd|rites of Sandhya
107:1|Brahmana- Yatis|Brahmana-Yatis
107:2|a ' forbidden woman,"or|a 'forbidden woman," or
107:2|bathe at, midday|bathe at midday
107:2|they deserve, A|they deserve. A
107:2|gi ing|giving
107:4|the happen! of|the happening of
107:4|cremation ground',|cremation ground,
107:5|A man, bitten, by|A man, bitten by
107:6|piece-of black|piece of black
107:6|its-sides,|its sides,
107:6|its. mouth|its mouth
# page n335: svargaya lokaya svaha
107:6|Mantra,'" Asou svargaya lokaya svalia"|Mantra, "Asou svargaya lokaya svaha"
107:6|Fre.-God|Fre-God
107:7|Ati-Krichchha. Vrata|Ati-Krichchha Vrata
108:1|SUTA (LomahARSHANA)|Suta (Lomaharshana)
108:1|them ts secure iong|them to secure long
108:1|inequitousa|inequitous,
108:2|evil cenfpany|evil company
# pages n337-n339
108:2|a full, regard|a full regard
108:2|and it is. Time|and it is Time
108:3|propitiate the Brdhmanas|propitiate the Brahmanas
108:3|small quantity of food|small quantites of food
108:3|yield to tha|yield to the
108:4|life lit.:—|life (lit.:—
108:4|good I qualities|good qualities
108:4|He who 'lives|He who lives
108:4|undoubtedly injj the|undoubtedly in the
109:1|not'lbe|not be
109:1|a new ohc.|a new one.
109:3|An 'intelligent|An intelligent
109:3|iikes|likes
109:4|separation frfim|separation from
# pages n342-n345
109:6|soul Only|soul only
109:8|digestion is blow|digestion is a blow
109:8|con nected|connected
109:10|indeed,.re|indeed, are
109:10|roam aboutin|roam about in
109:12|o-athered|gathered
109:12|even of an articulated|even of an unarticulated
109:12|(a bell of|(a hell of
110:2|places., No|places. No
110:3|desires' should|desires should
# pages n349-n353
111:1|said:-Now|said:—Now
111:1|creating arty hardship|creating any hardship
111:2|Pleasant jjideed|Pleasant indeed
111:3|in com placent|in complacent
111:4|the Brihmanas after|the Brahmanas after
111:4|Omk&r|Omkar
111:4|of the Brdhmanas.|of the Brahmanas.
111:5|Even" the Munis|Even the Munis
111:5|have kst their|have lost their
111:5|earth-with|earth with
111:5|Even m defeat|Even in defeat
111:5|moon-come|moon come
111:5|him -who|him who
111:5|Whoever ha not|Whoever has not
# page n351 prints "retalliated"
111:6|often retaliated|often retalliated
111:6|pleasantl-y|pleasantly
111:6|to-his|to his
111:6|the Bra-lnnanas.|the Brahmanas.
111:6|in battle; Even|in battle. Even
111:6|possessedof|possessed of
111:6|intelligence-It|intelligence. It
112:1|said:--There|said:—There
112:2|battle -thereafter|battle thereafter
112:2|dedi; cate|dedicate
113:1|and rilled as|and filled as
113:1|shall tap, the|shall tap the
113:1|A' little study|A little study
113:2|true penitence arid|true penitence and
113:2|say" help me" to|say "help me" to
# pages n355-n359
113:3|of the Brdhmanas;|of the Brahmanas;
113:3|and' distinction|and distinction
113:4|our or.-n destiny|our own destiny
113:4|good fortune wijl|good fortune will
113:4|(Shukrachiryya)|(Shukracharyya)
113:4|mighty RAvana|mighty Ravana
113:4|incarnation/ go|incarnation go
113:4|and Sitd had|and Sita had
113:4|Lakshmana Was|Lakshmana was
113:6|forbea-rance|forbearance
113:6|Neither by. prowess|Neither by prowess
113:6|rested unanswered, A thing|rested unanswered. A thing
113:6|wanted:—'What|wanted:—What
113:6|right moment- A man|right moment. A man
113:6|in a'prior|in a prior
113:7|Why do yo/l|Why do you
113:8|misery like& the|misery like the
# chapters 114-115
114:1|letters" Hari" a|letters "Hari" a
114:2|sold to others for money, white|sold to others for money, while
114:2|has beer incarcerated|has been incarcerated
114:2|a. close and|a close and
114:2|Trimulakam lit.,—|Trimulakam (lit.,—
114:3|-Excessive water|Excessive water
114:4|following, vis.,|following, viz.,
114:4|annoint-ment|annointment
114:4|(///., staying|(lit., staying
114:7|Cominointo age|Coming into age
114:7|O thou the foremost of the Bralimanas|O thou the foremost of the Brahmanas
114:7|consciousness lit., mind)|consciousness (lit., mind)
115:1|the ibw and|the low and
115:1|and their song walking|and their sons walking
115:1|a bad sort torments|a bad son torments
115:1|another's wife,' and|another's wife, and
115:2|beds and onions|beds and cushions
115:2|water passes-off|water passes off
115:2|A long pedestrian journey|A long pedestrial journey
115:2|is old age. (proves|is old age (proves
115:2|Water is-death|Water is death
115:2|to the noble.- Honour|to the noble. Honour
# pages n357, n361
113:4|happiness of unhappiness|happiness or unhappiness
114:2|to regate the|to regale the
114:2|What is thereto surprise|What is there to surprise
114:2|three different forms, the|three different forms), the
# page n356 (zoomed) prints "afflected"
113:4|life he is affected|life he is afflected
# pages n360, n365-n366
114:1|pleads vi counsel|pleads evil counsel
114:7|he shall, look upon|he shall look upon
114:7|insignificant men, Straws|insignificant men. Straws
114:7|an elephant Benevolence|an elephant. Benevolence
# pages n367-n374 (chapter 115)
115:4|the malicious, are intimacy|the malicious, an intimacy
115:4|the one-haff of|the one-half of
115:4|The-rest is|The rest is
115:4|changeful arid transient|changeful and transient
115:6|the unconquered. residue|the unconquered residue
115:7|of the. stars|of the stars
115:7|most Important|most important
115:7|truth-is the highest|truth is the highest
115:7|is happy, He is|is happy. He is
115:7|relations, He who|relations. He who
115:7|ruined Where women|ruined where women
115:7|AH accumulations|All accumulations
115:7|place where" you|place where you
115:7|be bid" adieu|be bid adieu
115:7|country where' there|country where there
115:7|independent living".|independent living.
115:7|after eleven, years|after eleven years
115:7|of Ways and means|of ways and means
115:7|on earth) serving|on earth, serving
115:8|A Suppliant for|A suppliant for
115:8|A Voluptuous man|A voluptuous man
115:8|a stranger, to sleep|a stranger to sleep
115:8|to the slaves) to|to the slaves, to
115:8|in love With their|in love with their
115:8|are healthy) free,|are healthy, free,
115:8|love of a woman A servant|love of a woman. A servant
115:8|ousted of it, The sun|ousted of it. The sun
115:8|gladly Unfolds|gladly unfolds
115:8|severed from therm Conduct|severed from them. Conduct
115:9|physical deformity)|physical deformity,
115:9|self immolation)|self immolation,
115:10|his boyhood;|his boyhood.
115:10|boy( like a heron amidst swanst cannot|boy, like a heron amidst swans, cannot
115:10|homely face:|homely face.
115:10|all stealing:|all stealing.
115:10|by Vishnu, the god" rial's learnt|by Vishnu. The god Hara learnt
# page n375 (chapter 116)
116:1|Suta said r—|Suta said:—
116:1|of practising' those|of practising those
116:1|by Which a mart may|by which a man may
116:1|answer alf his prayers'.|answer all his prayers.
116:1|lunar" phases and astral combinations".|lunar phases and astral combinations.
116:1|live upori a|live upon a
116:1|the day of the low,|the day of the vow,
116:1|the satisfaction" of|the satisfaction of
116:1|ownership-of|ownership of
116:1|Kuvera! and|Kuvera and
116:1|Opulence-to their|Opulence to their
116:1|the Votary sllalf fast|the Votary shall fast
116:1|god Brahmd which|god Brahma which
116:1|be rewarded! with opulence an-d|be rewarded with opulence and
116:1|Vighrresha and S'ankara',|Vighnesha and S'ankara,
116:1|moon's wane? and|moon's wane and
116:1|Kartikeya, en the|Kartikeya, on the
# pages n376-n378 (chapter 117); accents not kept
117:1|the twigs ot a|the twigs of a
117:1|day qf worship|day of worship
117:1|wor-r shipped|worshipped
117:1|and. confections|and confections
117:1|Audwvara twigs, and nutmeg should he|Audumvara twigs, and nutmeg should be
117:1|Pradyumna should he worshipped with Cham, paka|Pradyumna should be worshipped with Champaka
117:1|month qf Jaishtha|month of Jaishtha
117:1|of Apdmarga,|of Apamarga.
117:1|runs as ' Qm,|runs as "Om,
117:1|Uma-hhadra.|Uma-bhadra.
117:1|twigs should he dedicated to him with|twigs should be dedicated to him with
117:1|reads as '" Om,|reads as "Om,
117:1|origin-" n the month|origin." In the month
117:1|the god should he worshipped with the offerings of Vakula|the god should be worshipped with the offerings of Vakula
117:1|mani, festation|manifestation
117:1|Rudra should he|Rudra should be
117:1|offer-. ings|offerings
117:1|the de'.ty.|the deity.
117:2|has beet living|has been living
117:2|etc,;|etc.;
117:2|his honour, The|his honour. The
117:2|blessings of paternity,|blessings of paternity.
118:1|Brahma said:-Now|Brahma said:—Now
118:1|prac, tising|practising
118:1|Panchagavyami|Panchagavyam
118:1|the Brihmanas each|the Brahmanas each
118:1|follows:--"May|follows:—"May
# page n379
118:1|powders of freed barley|powders of fried barley
119:1|Brahma said;—|Brahma said:—
119:1|divine contemplation, He|divine contemplation. He
119:1|to the god, The|to the god. The
119:1|follows:—=" I|follows:—"I
119:2|the Vow,|the vow,
119:2|bits of. gold to the Brihmanas.|bits of gold to the Brahmanas.
119:2|all wishedfor ends.|all wished-for ends.
119:3|*|
# pages n380-n382 (chapter 120); "woshipped" is printed
120:1|said:-"=Now|said:—Now
120:1|the tirade of|the mode of
120:1|Rambha-Tfitiya-Vratam|Rambha-Tritiya-Vratam
120:1|Mafgas'iray procure|Margas'ira, procure
120:1|the Watered Kusha|the sacred Kusha
120:1|goddess.Gouri|goddess Gouri
120:1|be wofr shipped|be worshipped
120:1|Jaishtha With|Jaishtha with
120:1|of treadle (khanda)|of treacle (khanda)
120:1|should be Worshipped|should be worshipped
120:1|leaves iri the|leaves in the
120:1|A'shad'a;|A'shad'a.
120:1|S'ri should be worshipped in the month of 9'ravana|S'ri should be woshipped in the month of S'ravana
120:1|The Votary shall|The votary shall
120:1|the Vratam; The|the Vratam. The
120:1|the hldilth of|the month of
120:1|thus eelej brated|thus celebrated
120:1|clarified. butter|clarified butter
121:1|Chaturmisyam|Chaturmasyam
121:1|first under taken|first undertaken
121:1|follows:—-" May|follows:—"May
121:1|now Vowed for|now vowed for
121:2|having Worshipped|having worshipped
# pages n383-n385; "imparatively" is printed
122:1|imperatively obligatory|imparatively obligatory
122:1|thy risings from|thy rising from
122:1|As'vina tc the|As'vina to the
122:1|month of Kctrtika.|month of Kartika.
122:2|perfumes, retc,|perfumes, etc.,
122:2|use of oi and|use of oil and
122:2|without 'any apprehension|without any apprehension
123:1|A votary'of|A votary of
123:1|meal each] day|meal each day
123:1|vow of silence j perform|vow of silence; perform
123:1|A Brahrnana. votary|A Brahmana votary
123:1|for five days incense|for five days, incense
123:1|god Vasudeva"|god Vasudeva."
# page n386
123:2|the Viiva leaves|the Vilva leaves
123:2|the Java, flowers|the Java flowers
123:2|successively take tbe|successively take the
123:2|entitled' to the pleasures, of tbe two|entitled to the pleasures of the two
123:3|is imperatively obligatory|is imparatively obligatory
123:3|visiting tbe shades|visiting the shades
123:3|entitled to. the|entitled to the
123:3|resume his, usual|resume his usual
123:3|permeated, with|permeated with
123:3|regarded, as. consigned|regarded, as consigned
# pages n387-n388
124:1|and Philguna,|and Phalguna,
124:1|god Mahideva|god Mahadeva
124:2|wore on and. night|wore on and night
124:3|in the compass of|in the company of
124:3|faithful dog! which|faithful dog which
124:4|perform a Roma|perform a Homa
# pages n389-n391; "by by" at the page turn is as printed
125:1|dark fort nights|dark fortnights
125:1|queen Gindhari|queen Gandhari
125:1|sons in consequence Hence|sons in consequence. Hence
125:1|day followingi One|day following. One
125:1|by a Kali of|by a Kala of
125:1|after death-|after death.
126:1|mystic Manda-lam|mystic Mandalam
126:1|Jamuna Mahanadi,|Jamuna, Mahanadi,
126:1|approaches-The|approaches. The
126:2|location, virtue',|location, virtue,
127:1|is-called|is called
127:1|This Bliaimi|This Bhaimi
127:1|irreverence';|irreverence;
127:1|so-doing One|so-doing one
127:2|Kalindiand|Kalindi and
# pages n392-n395; print has "beisance" (all scans) and "fore-headed"
127:2|Kuru-Kshatra,|Kuru-Kshetra,
127:3|to Varaha;"its lips|to Varaha;" its lips
127:3|reads as" Om, obeisance to Krodhakriti;"its|reads as "Om, obeisance to Krodhakriti;" its
127:3|deep-voiced one;"its|deep-voiced one;" its
127:3|S'rivatsadhari;"its|S'rivatsadhari;" its
127:3|thousand-headed one;"its|thousand-headed one;" its
127:3|lord of all;"its|lord of all;" its
127:3|"Om,. obeisance|"Om, obeisance
127:3|universe;"its|universe;" its
127:3|Master,"and|Master," and
127:3|"Om, Obeisance to the hundred-motsthed|"Om, beisance to the hundred-mouthed
127:4|apparels-containing|apparels containing
128:1|S'Sstras|S'astras
128:1|bellmetal,. nor|bellmetal, nor
128:1|Brahmakrichchha- Vratam|Brahmakrichchha-Vratam
128:1|Mantram.; and|Mantram; and
128:1|the Dsvasya,|the Devasya,
128:2|of si divine|of a divine
128:2|tonsure,' investiture|tonsure, investiture
128:2|charities" and|charities and
128:3|(solar) 'month is com-' puted|(solar) month is computed
128:3|twenty-se/en|twenty-seven
128:3|the' sixth|the sixth
# pages n396-n399; "in the mouth of Kartika" is printed
129:1|Bkahma said|Brahma said
129:1|of prao rising the|of practising the
129:1|and "Urn, obeisance|and "Om, obeisance
129:1|abjure tha use|abjure the use
129:1|prosper-, ous|prosperous
129:1|month of Magna,|month of Magha,
129:1|(Ganapati))|(Ganapati)
129:1|Padmadaushtra|Padmadanshtra
129:1|Tne reward|The reward
129:1|longevity!|longevity
129:1|Japa and Horaa|Japa and Homa
129:1|offerings 0/ Damanaka|offerings of Damanaka
129:1|aboveaid|abovesaid
129:2|etc.,. in either|etc., in either
129:2|serpents-in the|serpents in the
129:2|month of Bhadra., and|month of Bhadra, and
129:2|ward off-the|ward off the
129:2|iprophylasis|(prophylasis
130:1|said.-—Similarly|said:—Similarly
130:1|'should b worshipped|should be worshipped
130:1|day, bean immortal|day, bear immortal
130:1|Sun-Gd|Sun-God
130:1|guide inthe|guide in the
# pages n400-n404 (chapters 130-131)
131:1|deities -S'iva,|deities S'iva,
131:1|consisting o( fruits|consisting of fruits
131:2|Rohini-Asmtami Vratam|Rohini-Ashtami Vratam
131:2|Govinda,"(the|Govinda," (the
# page n402: the "I" before "who" is a speck
131:3|individuality, and I who,|individuality, and who,
131:3|(lit. „the|(lit., the
131:4|who Utters your|who utters your
131:4|run to-my rescue|run to my rescue
131:4|to-Krishna|to Krishna
# chapter 132
132:1|practised in ' my|practised in my
132:1|eight pihchfuls of cooked, rice|eight pinchfuls of cooked rice
132:2|rice, should, be|rice, should be
132:2|greenish. golden|greenish golden
132:2|the" Vang, etc.,"Vijam.|the "Vang, etc.," Vijam.
132:2|city of, Pataliputra|city of Pataliputra
132:2|Vira had' a wife|Vira had a wife
132:2|One, hot day|One hot day
132:2|began', to wander|began to wander
132:2|the'Ganges|the Ganges
132:2|in -quest|in quest
132:2|lotus steins|lotus stems
# pages n405-n406
132:3|her severe and said" I shall|her silence and said "I shall
132:3|fate-Vira|fate. Vira
132:3|took ruvay his|took away his
132:3|God of Death', Vijaya|God of Death), Vijaya
132:3|lived there Happy|lived there happy
132:4|*|
133:1|said:—-He,|said:—He,
133:1|me grieflessin life|me griefless in life
# pages n407-n408
133:2|A 'gift|A gift
133:2|worshipped heron that day|worshipped her on that day
133:2|the wangushtha-Kanishtha|the "Angushtha-Kanishtha
133:2|"Namah.Svaha,|"Namah, Svaha,
133:2|Chand-ogra, Charidavati, CUandarupa|Chandogra, Chandavati, Chandarupa
133:2|like yosy dawn; Ctoandogra.|like rosy dawn; Chandogra
133:2|and is, sacred|and is sacred
133:2|be worshipped., The|be worshipped. The
133:2|of the, moon's|of the moon's
133:2|the V Kali, Kali"|the "Kali, Kali"
# pages n409-n411
134:2|reciting the Matntra,|reciting the Mantra,
134:2|Bramhirviy Maheshi,|Bramhani, Maheshi,
134:2|Chamundari Chandika,|Chamunda, Chandika,
134:2|S'iv3r Kshama,|S'iva, Kshama,
134:2|Svaha, iand Svadha." Then image|Svaha, and Svadha." The image
134:2|virgins,.! maidens,|virgins, maidens,
134:2|and Charidalas|and Chandalas
134:2|worshipping-the|worshipping the
134:2|cloths-, etc.,|cloths, etc.,
134:2|Maha-Navanai, a votary ca win|Maha-Navami, a votary can win
135:1|of ffiC: ninth|of the ninth
135:1|of A's'vinv should|of A's'vin, should
135:1|is field as|is held as
135:1|This.Vratanr is called Vira Navamr.|This Vratam is called Vira Navami.
135:2|of Chaiira,|of Chaitra,
135:2|charmed Hfe|charmed life
135:3|of AVvin.|of A's'vin.
135:3|a gift ' ©f ten reows|a gift of ten cows
135:3|the presidwvsf'Deiti'es o the|the presiding Deities of the
135:3|the Braliinana. The merib-of-the. performance|the Brahmanas. The merit of the performance
135:3|the, universe.. This|the universe. This
135:3|Digdas'anii.|Digdas'ami.
135:4|Bakiima said:—For worshipping, the|Brahma said:—For worshipping the
135:4|day of, the|day of the
135:4|phase ot the moon with-various|phase of the moon with various
135:4|with' wealth|with wealth
135:4|progt-ny,|progeny,
135:4|celestial' saints. The-Rishis|celestial saints. The Rishis
135:4|Pnlalia. Kratu,|Pulaha, Kratu,
135:4|should be-, worshipped|should be worshipped
135:4|of Dama-, naka|of Damanaka
135:4|Ashokashtanir|Ashokashtami,
135:4|Digdas'ami- Vrata.|Digdas'ami Vratas.
136:1|night meal,' or a single me'alin|night meal, or a single meal in
136:1|He should' refrain|He should refrain
136:1|exercise; and sexual intercourse.:|exercise and sexual intercourse.
136:2|Tlie day|The day
# pages n411-n413 (chapters 136-137)
136:2|god Vetmana|god Vamana
136:2|Naividyas consisting' of|Naividyas consisting of
136:2|Manifestation the God,|Manifestation of the God,
136:3|",Salutation|"Salutation
136:3|of this life Be|of this life. Be
137:1|Brahma said;—|Brahma said:—
137:1|Damanaka. leaves|Damanaka leaves
137:1|TheNmerit|The merit
137:1|follows;—-|follows:—
# page n413: the address is set as its own paragraph
137:1|SPLIT|"O thou who sufferest
137:1|" O thou who sufferest|"O thou who sufferest
137:1|Takshaka, on 'the|Takshaka, on the
137:1|phase-of the|phase of the
# pages n413-n414 (chapter 138); "geneology", "wasVatsapriti" are printed
138:1|eeneo!o?v|geneology
138:1|of I lie eternal|of the eternal
138:1|"' The Sun God created JManu|The Sun God created Manu
138:1|named Il, who|named Ila, who
138:1|with IIS and|with Ila and
138:1|Sudyumna I la had|Sudyumna Ila had
138:1|called KaYusha|called Karusha
138:1|son namad Marutta|son named Marutta
# page n415
138:3|named An ant a, and Atlanta|named Ananta, and Ananta
138:3|called Dhirstaka Who|called Dharstaka who
# pages n415-n418 (138:4)
138:4|named Vish varata|named Vishvarata
138:4|had a s&h named|had a son named
138:4|of Dhutidumara. Thin|of Dhundumara. This
138:4|called Maridhata who|called Mandhata who
138:4|The. son begotten|The son begotten
138:4|Harisb Chandra|Harish Chandra
138:4|father of SinHhudvipa|father of Sindhudvipa
138:4|father of ja.|father of Aja.
138:4|four sons, via.,|four sons, viz.,
138:4|begat PSripatra, and. Paripatra|begat Paripatra, and Paripatra
138:4|son of Clihala and|son of Chhala and
138:4|Sndars.ana begat|Sudars'ana begat
138:4|of Vrihaduktba.|of Vrihaduktha.
138:4|of Su-dhriti was|of Sudhriti was
138:4|son of Krithata was|son of Kritirata was
138:4|Svarnaroml, whose|Svarnaroma, whose
138:4|Hrasvaromd, whose son was:|Hrasvaroma, whose son was
138:4|of Kshemafi. Kshemari. begat|of Kshemari. Kshemari begat
138:4|RSmaratha begat|Ramaratha begat
138:4|of Sus'rtrta wa Jaya|of Sus'ruta was Jaya
138:4|Vijava bfgat|Vijaya begat
138:4|father of Dhriii.|father of Dhriti.
# 139: leaves n418-n424 read on the page images
139:1|NSra-y'ana|Narayana
139:2|son of Arnavasu,|son of Amavasu,
139:2|Kancban's|Kanchan's
139:2|Janbu's|Janhu's
139:2|Apajapaka' was|Apajapaka was
139:3|Vriddha Was Suhotra who liad three sons, via.,|Vriddha was Suhotra who had three sons, viz.,
139:3|Kishya,|Kashya,
139:3|son of Brbhu|son of Bibhu
139:3|Sukumftra|Sukumara
139:3|Dhrista ketu,|Dhristaketu,
139:4|son of Snhasrajit|son of Sahasrajit
139:4|father ol Haya|father of Haya
139:4|Bhadras'renva|Bhadras'renya
139:4|had tour sons|had four sons
139:5|con-duct|conduct
139:5|three sons, via.,|three sons, viz.,
139:5|Prithusr'rava|Prithus'rava
139:5|S'it.igu|S'itagu
139:5|five sons via.,|five sons viz.,
139:5|Prrthurukma|Prithurukma
139:5|son was Dhrhi.|son was Dhriti.
139:6|Devavrita.were|Devavrita were
139:6|Ayuajit|Ayutajit
139:6|Deva( and Vi ihaspati|Deva, and Vrihaspati
139:6|Niglma|Nighna
139:7|God- Vishnu|God-Vishnu
139:8|the sous of|the sons of
# 139:9 new indented paragraph on page 401 at "Devaki became"
139:9|SPLIT|Devaki became the mother of six
139:9|S'aini|S'ami
139:9|Sva)ambhoja|Svayambhoja
139:9|father Si -.fttridika.|father of Hridika.
139:9|The son of, Shura|The son of Shura
139:9|Vidiiratha|Viduratha
139:9|Shatadhanii|Shatadhanu
139:9|another Wife|another wife
139:9|Shriitadeva|Shrutadeva
139:9|twti Sons|two sons
139:9|Pritha Was|Pritha was
139:9|begat oh the person|begat on the person
139:9|Yudtiisthira, While|Yudhisthira, while
139:9|king Panda|king Pandu
139:9|Madri;|Madri,
139:9|two stiris|two sons
139:9|Sahadeva begot|Sahadeva, begot
139:9|her 'person|her person
139:9|Astovis|Ashvis
139:9|before Marriage who was named Kama.|before marriage who was named Karna.
139:9|Shrutadeva Was|Shrutadeva was
139:9|Dantavakra Who|Dantavakra who
139:9|Shishiipala|Shishupala
139:9|begat oh his wife|begat on his wife
139:9|Ulmaka, etc,|Ulmaka, etc.,
139:9|Devaki becdrhe the mother of sik sons, who were himed kirtimana,|Devaki became the mother of six sons, who were named Kirtimana,
139:9|tJdarya, Bhadraseha,|Udarya, Bhadrasena,
139:9|and. Bhadradeva|and Bhadradeva
139:9|si soha bf|six sons of
139:9|Valararha|Valarama
139:9|and krishna|and Krishna
139:9|thousand Wives|thousand wives
139:9|'Lakshmana|Lakshmana
139:9|arid jarrtvavati|and Jamvavati
139:9|Shamva Were|Shamva were
139:9|Pradyiirrtna begat on His Wife|Pradyumna begat on his wife
139:9|who' was|who was
139:10|Bharya. whose|Bharya, whose
139:10|Karnndhama|Karandhama
139:12|of Anu. whose|of Anu, whose
139:12|Tlie son ef|The son of
139:12|S'hivi|Shivi
139:12|who. was|who was
139:12|Ana-, pala|Anapala
139:12|Dhannaratha|Dharmaratha
139:12|father of Kama. The son of Kama was Vrisbasena.|father of Karna. The son of Karna was Vrishasena.
# 140: "Kauva" (140:1) and "socond" (140:3) are print typos, kept
140:1|Ratinara, wliose|Ratinara, whose
140:1|Vitatha, wliose|Vitatha, whose
140:1|Trayaruni, wliose|Trayaruni, whose
140:2|son. named|son named
140:2|Tlie son of. Yamina|The son of Yamina
140:2|Dlmtimana|Dhritimana
140:2|Suparsliva|Suparshva
140:2|was Kntu,|was Kritu,
140:3|Sbaradvana|Sharadvana
140:3|Sharadvjtnai|Sharadvana
140:5|was'Shamvarana|was Shamvarana
140:5|Kuru Sudhanu|Kuru, Sudhanu
140:5|was. Suhotra|was Suhotra
140:5|Vrihadtatha|Vrihadratha
140:5|whose sou was|whose son was
140:6|named jarasandha.|named Jarasandha.
140:6|son of larasandha|son of Jarasandha
140:7|SSrvabhauma|Sarvabhauma
140:7|of A'vidhita.|of A'vadhita.
140:7|who wasthe|who was the
140:7|of Riksha, The|of Riksha. The
140:7|paternity ' to|paternity to
140:8|Vicliitraviryya. Vjchifcraviryya|Vichitraviryya. Vichitraviryya
140:8|had by bis wife|had by his wife
140:8|had a sen named|had a son named
140:8|a son nanud|a son named
140:8|Ya,lcmayi|Yandhayi
140:8|Abhfmanyu|Abhimanyu
140:8|Jaiiamejaya. Now hear tne|Janamejaya. Now hear me
141:1|Harisaid;—|Hari said:—
141:1|Mukavani,|Mukavana,
141:2|was Udaria,|was Udana,
141:2|whose 'son|whose son
141:3|Manu-deva|Manudeva
141:3|Krilajit|Kritajit
141:3|Shuddhddana|Shuddhodana
141:3|Seriajit, whd|Senajit, who
141:4|princes of. Magadha|princes of Magadha
141:4|Surapi, Whose sort|Surapi, whose son
141:5|nor dpcati is|nor decay, is
141:5|ether vvill be merged i the etherine|ether will be merged in the etherine
141:5|Ahanklra|Ahankara
141:5|un manifest|unmanifest
141:5|Many Icings|Many kings
141:5|Therefore Walk|Therefore walk
141:5|work Out|work out
142:1|and prdi tected|and protected
142:1|advent oh this|advent on this
142:1|the Vedfts. H several|the Vedas. His several
142:1|Fish Tortoise, tc.|Fish Tortoise, etc.
142:1|Fish -in|Fish in
142:1|demon hayagriva|demon Hayagriva
142:1|with the,gods|with the gods
142:1|oceari ftif ambrosia|ocean for ambrosia
142:1|Ohahvantate,|Dhanvantara,
142:1|the propouhdfct of|the propounder of
142:1|Dlianvantari|Dhanvantari
142:1|wife Ska.|wife Sita.
142:3|lived in te city|lived in the city
142:4|authorities an a|authorities on a
142:4|enshrouded m a|enshrouded in a
142:4|"h is the energy|"It is the energy
142:4|asceticism, arid|asceticism, and
143:1|shall nan-ate|shall narrate
143:1|R&mayanam|Ramayanam
143:1|son of the Suh-God|son of the Sun-God
143:1|had Jfour sons|had four sons
143:1|Vishvami'tra|Vishvamitra
143:1|married Urmila;.|married Urmila;
143:1|Yudhajit When|Yudhajit. When
143:1|oi his. dominion|of his dominion
143:1|a period fourteen years|a period of fourteen years
143:1|Shringabera, He|Shringabera. He
143:2|rites of tiis father|rites of his father
143:2|ruled the king, dom|ruled the kingdom
143:2|Rama there after|Rama thereafter
143:2|this Rikshasi|this Rakshasi
143:2|expired shouting',|expired shouting,
143:2|to the rest of Rama|to the rescue of Rama
143:2|dark souled|dark-souled
143:4|the fast earthly rites|the last earthly rites
143:5|saw Shafnpati.|saw Shampati.
143:5|to Sita. the signet|to Sita the signet
143:5|' Do not be dejected, O Maithili,"observed|"Do not be dejected, O Maithili," observed
143:5|Whereupon Sita. unfastened|Whereupon Sita unfastened
143:5|her reijnest,|her request,
143:5|thatched" roofs|thatched roofs
143:6|Rakshasa-bero|Rakshasa-hero
143:7|out of ah Ordeal|out of an Ordeal
# print reads "aeriel"
143:7|the aerial car|the aeriel car
144:1|Putana Was engaged|Putana was engaged
144:1|pretext ait suckling|pretext of suckling
144:1|Krishna Sucked|Krishna sucked
144:1|and Worshipped|and worshipped
144:1|God lhdra|God Indra
144:1|and Malla who|and Malla, who
144:2|krishna had eight|Krishna had eight
144:2|king Vana.,|king Vana.
144:2|the atonement of Usha|the elopement of Usha
145:1|story of th Maha bharatam.|story of the Mahabharatam.
# print: "Krishna,s" (apostrophe set low)
145:1|fact of Krishna espousing|fact of Krishna's espousing
145:1|was Atri The|was Atri. The
145:1|king of Kasbi.|king of Kashi.
145:1|holy Vyisa.|holy Vyasa
145:1|five sons-,|five sons,
145:2|By a predominance of fate|By a preordinance of fate
145:2|sons of Dhritarishtra|sons of Dhritarashtra
145:2|(dons of Pandu)|(sons of Pandu)
145:2|slow ts devise|slow to devise
145:2|mighty Pandavis|mighty Pandavas
145:3|obtained a dar named Nandi? ghosa,|obtained a car named Nandighosa,
145:3|Kama aijd Shakuni|Karna and Shakuni
145:4|and tlie Pandavas|and the Pandavas
145:4|Duryodhana' s|Duryodhana's
145:5|who bad never|who had never
145:5|knowledge slnd purity|knowledge and purity
145:6|'Then Drona, the preceptor ot the race' of Kuru,|Then Drona, the preceptor of the race of Kuru,
145:6|days trie battle|days the battle
145:6|that, Kama became|that, Karna became
145:6|last, Kama, tossed|last, Karna, tossed
145:7|of Draupadi, Arjuna,|of Draupadi. Arjuna,
145:7|obsequies in. honour|obsequies in honour
145:8|Vishv&mitra|Vishvamitra
102:2|to his Own servants|to his own servants
105:6|a Paraka-Vrata,|a Paraka-Vrata.
# OCR reads i for accented a
107:2|A Brihmana shall|A Brahmana shall
107:3|belonging to the Brihmana,|belonging to the Brahmana,
107:4|Garbhasriva|Garbhasrava
# checked on pages 335, 338, 347, 348
113:4|his own fate and even|his own fate, and even
113:6|and manifest;—What|and manifest:—What
115:2|a Brihman, by|a Brahman, by
115:3|rough-haired Brahmani,|rough-haired Brahmana,
# to check on the page images
# page 347
115:3|in a philanthropic cause|in a philanthrophic cause
109:6|and stretching out, his|and stretching out his
# pages 302, 304, 307 seen on the images
105:7|(Vritya)|(Vratya)
105:9|Ablution, Vow of silence|Ablution, vow of silence
106:2|in succession.|in sucession.
# page 321: speck after "a"
109:6|a. non-giver|a non-giver
# pages 330-331 images: no comma after command; colon after habits
111:6|exert and command, success|exert and command success
112:1|habits; He|habits: He
# reader D: chapters 146-177
146:1|to the' sages|to the sages
# page n443 reads Papma with circumflex
146:1|Pdpma|Papma
# page n444: "the term Nidanam"
146:1|the terra Nidanam|the term Nidanam
146:2|the ntimi ber nature|the number nature
146:2|involved iri a disease|involved in a disease
146:2|Sankhyd|Sankhya
146:2|Vik'alpa|Vikalpa
# page n445
146:2|winter, etc.j help|winter, etc., help
146:2|Nirupanam;.|Nirupanam).
146:2|(Nidanam)i etc.)|(Nidanam), etc.,
146:2|A variety of injudicious|A vareity of injudicious
146:2|Sharat months of|Sharat (months of
146:2|spring (Baisha-Icha and jfaishtha)|spring (Baishakha and Jaishtha)
146:3|natal star,' false|natal star, false
146:3|Kapham '.produce chemical' changes|Kapham produce chemical changes
# page n448: "cough, and discolouring"
147:2|cough) and|cough, and
147:2|fver,ffche deranged|fever, the deranged
147:2|Pittam,. on account|Pittam, on account
147:2|In ail other|In all other
147:2|through. the potency|through the potency
147:2|which maybe grouped|which may be grouped
# page n450: "the patient laughs"
147:2|the patients laughs|the patient laughs
147:2|sensation in. the body|sensation in the body
147:3|characterise the on& due|characterise the one due
# page n450: lower-case "sexual"
147:3|ungratified Sexual|ungratified sexual
147:3|"shyness, and' a n on -relish for food:|shyness, and a non-relish for food.
147:3|Concerted action|concerted action
147:3|Pittam and' Kapham|Pittam and Kapham
147:3|Incases of|In cases of
147:5|horripila: tion|horripilation
147:5|body..Contrary|body. Contrary
147:6|and Chaitra) Hence|and Chaitra). Hence
147:7|for' sevendays|for seven days
147:8|morbificprinciples|morbific principles
# page n453: "Chaturthaka"
147:8|and Chaturthaki (quotodian)|and Chaturthaka (quotodian)
147:8|lymphchyie|lymphchyle
147:8|virulence..The disease|virulence. The disease
# page n453: "of these days"
147:8|of these das,|of these days,
147:8|In this fever tne|In this fever the
147:8|fat, mar row,|fat, marrow,
147:8|the. knee-joints|the knee-joints
147:8|diatheses'through|diatheses through
# page n455: "equality"
147:8|their t-quality|their equality
147:8|Cliaturthaka-type|Chaturthaka-type
147:8|any'attenuation,|any attenuation,
147:8|The. fever|The fever
147:10|known as' Pralepaka|known as Pralepaka
147:11|feces of. the|feces of the
147:11|as Ratrij vara,|as Ratrijvara,
147:12|the. bone|the bone
147:12|the atrooliy|the atrophy
147:12|This type af|This type of
147:13|perfectly" gone|perfectly gone
# page n449: "vertigo, and thirst, etc. Somnolence, langour"
147:2|vertigo and thirst|vertigo, and thirst
147:2|Somnolence langour|Somnolence, langour
# page n459
148:1|bile-eharged|bile-charged
148:1|of the Ayurveda The blood|of the Ayurveda. The blood
148:1|(dyspnceai with|(dyspnoea) with
148:1|mark the premonitory stage|mark the premonitary stage
# page n460: printed "derenged"
148:2|both the deranged Vayu and Kapham act|both the derenged Vayu and Kapham act
148:2|given' to|given to
149:1|Dhanvantarl said;—|Dhanvantari said:—
149:1|its course The disease|its course. The disease
149:1|in the Order of|in the order of
149:1|of coughs Parchedness|of cough. Parchedness
149:1|Apttonia,|Aphonia,
149:1|may be' also|may be also
149:2|bilious type|billious type
149:2|are tins symptoms, Which|are the symptoms, which
149:3|united With the|united with the
149:3|heart While spitting; Or hawking|heart while spitting; or hawking
149:3|joints, Supervene;|joints, supervene;
149:3|In this Stage|In this stage
149:3|of Ptbisis|of Pthisis
149:3|There is"extreme|There is extreme
149:3|dyspncoa and|dyspnoea and
149:3|heavy meala PrOs-; tration|heavy meals. Prostration
149:3|specific Symptoms|specific symptoms
# page n462
149:4|Raja Yakshrna|Raja Yakshma
149:4|ailment trhicb|ailment which
149:4|the ladies of old|the maladies of old
149:4|dysjsncea,|dyspnoea,
149:4|ends thi Etiology|ends the Etiology
150:1|Dhanvantart said:—|Dhanvantari said:—
150:1|(Shvasa. A case|(Shvasa). A case
150:1|or the' enraged|or the enraged
150:1|Urdha-. Shvasa.|Urdha-Shvasa.
150:1|Tha enraged Vayu|The enraged Vayu
150:1|A. wheezing|A wheezing
150:1|obliged to, sit|obliged to sit
150:1|of tha patient|of the patient
# page n464: printed "epiliptic"
150:2|fever, epileptic fits|fever, epiliptic fits
150:3|becomes bard and|becomes hard and
150:3|AH chance|All chance
150:3|found to he stuffed|found to be stuffed
# page n465: "to retire."
150:3|prudent te retire,|prudent to retire.
151:1|Nidi nam of Hiccough- Hiccough|Nidanam of Hiccough. Hiccough
151:1|number 'of types|number of types
151:1|as L.ose mentioned|as those mentioned
151:1|are u&med as|are named as
151:1|Ksbudra,|Kshudra,
151:1|This typed hiccongh|This type of hiccough
151:1|root of the threat,|root of the throat,
151:1|labour, find abates|labour, and abates
151:1|Delirium, Vomiting,|Delirium, vomiting,
151:1|jthe eyebrows|the eyebrows
151:1|which is. riot|which is not
151:1|the afore. said|the afore-said
# page n466 bottom: a whole line was lost (printed "Nidnam")
152:1|the Nidnam RSja Yakshma, wasting|the Nidnam of Raja Yakshma (pulmonary consumption). The terms Raja Yakshma, wasting
152:2|disease, ami certainly|disease, and certainly
152:2|over-fat.igu.ing|over-fatiguing
152:2|factors of' Raja-Yakshma|factors of Raja-Yakshma
152:2|as amestomnses of|as amestomoses of
# page n469 prints "orfices"
152:2|the orifices of|the orfices of
152:3|studded With bits|studded with bits
152:3|Hpdrawn breath|updrawn breath
152:3|deranged VSyd,|deranged Vayu,
# n469 damaged; Google leaf g468 reads "Pittam should be"
152:3|deranged Pitta.-. v"? ascribed|deranged Pittam should be ascribed
152:3|extremities dysentery;|extremities, dysentery;
152:3|one half qf the body, waters bash,|one half of the body, waterbash,
152:3|Raja Yakshmi.|Raja Yakshma.
152:3|a. pthisis patient|a pthisis patient
152:3|by drawing, upon|by drawing upon
152:3|take In hand|take in hand
152:3|fully [developed,|fully developed,
152:3|Tha voice|The voice
152:3|deranged Vayu,. the|deranged Vayu, the
152:3|gloss and beat,|gloss and heat,
152:3|patient eels as|patient feels as
152:3|in Raja' Yakshma.|in Raja-Yakshma.
152:3|a wise physU cian|a wise physician
152:3|symptoms Would be|symptoms would be
152:3|blood spitting, foul-smell|blood-spitting, foul-smell
153:1|Duaktvanfarl said:—|Dhanvantari said:—
153:3|deranged Kapha m,|deranged Kapham,
153:3|specific indicatioiis.|specific indications.
154:1|Dhanvantarl said:—|Dhanvantari said:—
154:1|the Nidinam of|the Nidanam of
154:1|is Often found|is often found
154:1|are th symptoms|are the symptoms
154:1|symptoms, Which should|symptoms, which should
154:1|Vayu arid Pittam|Vayu and Pittam
# page n474: "help their digestion", "is but an indication of wasting or"
154:2|help theit digestion|help their digestion
154:2|principle)' is kutatrr indication of wastingtor consumption|principle) is but an indication of wasting or consumption
155:1|the Nida-nam of|the Nidanam of
155:2|acid-.digestion|acid-digestion
155:2|in this world, A drunkard|in this world. A drunkard
155:2|honour and dishonour or|honour and dishonour, or
155:2|only royal 'road|only royal road
155:3|type cjf Madatyayam|type of Madatyayam
155:3|A Madatyaya-pfttient|A Madatyaya-patient
155:4|epileptic fitaj dyspnoea thirst|epileptic fits, dyspnoea thirst
155:4|of tne morbific|of the morbific
155:4|of the body; In the Vatajatype|of the body. In the Vataja type
155:4|types of Madttyayam|types of Madatyayam
155:4|and. Jaints away, regaining Consciousness very soots after|and faints away, regaining consciousness very soon after
155:4|The cdmplexibri becomes blue Or yellow|The complexion becomes blue or yellow
155:4|eyes become red Or yellow|eyes become red or yellow,
155:4|suffers front nausea|suffers from nausea
155:4|are coinbhiedly exhibited|are combinedly exhibited
# page n478: "of the morbific principles of his body"
155:4|condition df the morbific principles! t his body|condition of the morbific principles of his body
155:4|any serise-restoring|any sense-restoring
155:4|The (unctions|The functions
155:4|this disease; and|this disease, and
155:4|on a.swoon in Madatyayam, Which|on a swoon in Madatyayam, which
155:4|ocean of Mad&tyayam|ocean of Madatyayam
156:1|O Sushrura,|O Sushruta,
156:1|two classes-such as|two classes such as
156:1|rectum. The' passage|rectum. The passage
156:1|external orifice of|external orfice of
156:1|outskirts of which|outskirt of which
156:3|violent straining, at|violent straining at
156:3|a heavy, strain|a heavy strain
156:3|strain on, the|strain on the
156:3|are factors, which|are factors which
156:3|(Gen ito-urinary|(Genito-urinary
156:3|angry. Apana,|angry Apana,
156:3|congestion ia. those|congestion in those
156:4|symptoms., which|symptoms, which
156:4|of-this. disease, [axe impaired|of this disease, are impaired
156:4|calves 'of the|calves of the
156:4|a burning, sensation|a burning sensation
156:4|umbilicus, ia passed,|umbilicus, is passed,
156:4|loud reports, andjbleeding.|loud reports, and bleeding.
156:5|condition; of|condition of
156:5|hsemorrhoid growths|haemorrhoid growths
156:5|becomes, thinner|becomes thinner
156:5|pale-and sallow|pale and sallow
156:5|and, the whole|and the whole
156:5|worm-eaten, tree|worm-eaten tree
156:5|regions, of the|regions of the
156:5|deafness, ' and|deafness, and
156:5|pain in, the|pain in the
156:5|constantly' spits and) evinces no desire, for food/a,ndi remains, drowsy|constantly spits and evinces no desire for food, and remains drowsy
156:5|washing, of meat, is. secreted|washing of meat, is secreted
156:5|rectum,.|rectum.
156:6|a some cases|In some cases
156:6|in others. they|in others they
156:6|due to. the|due to the
156:6|sup, jxurate,|suppurate,
156:6|Vayu,. the polypi|Vayu, the polypi
156:6|hard-, and|hard, and
156:6|Simp of them|Some of them
156:6|Kadarnva flowers-.|Kadamva flowers,
156:6|size and! shape|size and shape
156:6|eructation.,|eructation,
156:6|the heat, an-d an|the heart, and an
156:6|in this. type|in this type
156:6|and) much|and much
156:6|eyes and' face oi of|eyes and face of
156:6|make-their|make their
156:6|of the disease, fn the|of the disease. In the
156:6|afleshy smell|a fleshy smell
156:6|a thi c bloody|a thick bloody
156:6|tongues of' parrots|tongues of parrots
156:6|epi leptic|epileptic
156:6|foodare|food are
156:6|passes-a|passes a
156:6|hard undigested, feces|hard undigested feces
156:6|coloured;green, yellow or-bloody|coloured green, yellow or bloody
156:6|polypi-are|polypi are
156:6|the-skin,|the skin,
156:6|urine eyes, etc., of-the|urine, eyes, etc., of the
156:6|type of' the disease, n. the Shleshnuaja|type of the disease. In the Shleshmaja
156:6|thick an.d, flat|thick and flat
156:6|felt softto|felt soft to
156:6|by absorb ing|by absorbing
156:6|haemorrhoids jnay|haemorrhoids may
156:6|A case &f haemorrhoids in Which the podypi|A case of haemorrhoids in which the polypi
156:6|growth arid are|growth and are
156:6|on the bute or|on the outer or
156:6|of the tectum and in Which|of the rectum, and in which
156:6|medical treats ment. Polype Which ate|medical treatment. Polype which are
156:6|up On the|up on the
156:6|or On the|or on the
156:6|and Felt|and felt
156:6|Vyina Vayu|Vyana Vayu
156:6|deranged kapham|deranged Kapham
156:6|of Cbarmakilasj a|of Charmakilas, a
156:6|felt irk the growths;|felt in the growths;
156:6|capped, While|capped, while
156:6|colour With the surrounding skirt. Ah|colour with the surrounding skin. An
156:6|dis orders|disorders
157:1|Ftifianvantaftl said:—|Dhanvantari said:—
157:1|O Sushtuta; discourse Oh the|O Sushruta; discourse on the
157:1|of Atlsara (dysentery) arid|of Atisara (dysentery) and
157:1|(Liertterifc diarrhcaa.)|(Lienteric diarrhoea.)
157:1|and kaphairt, as Well as|and Kapham, as well as
157:1|may Be set|may be set
157:1|Atisara, Which admits|Atisara, which admits
157:1|quantities df water|quantities of water
157:1|or df inordinate|or of inordinate
157:1|lard, oil) butter, ot cakes|lard, oil, butter, or cakes
157:1|be [likewise|be likewise
157:1|with 2 sense|with a sense
157:1|the Vltaja-type|the Vataja-type
157:1|withdyspncea and|with dyspnoea and
157:1|and a Burning|and a burning
157:1|about the. anus|about the anus
157:2|the VSta-Paittika-type|the Vata-Paittika-type
157:2|of Atisira|of Atisara
157:3|nausea vith|nausea with
157:3|predotninence|predominence
157:3|either Ana or|either Ama or
157:4|internal glands fgulmas)|internal glands (gulmas)
157:4|Vataja'-Grahini|Vataja-Grahini
157:4|with, loud report|with loud report
157:4|Acid eructations, with|Acid eructions, with
157:4|vomiting, repugnance for|vomiting, reprugnance for
157:4|charged with mucous All|charged with mucous. All
157:4|should °e regarded|should be regarded
158:1|discourse-on the.(Etiology|discourse on the (Etiology
158:1|and Mutrakmchchha|and Mutrakrichchha
158:1|of the,body such|of the body such
158:1|penisj(urethca),|penis (urethra),
158:1|greatest pain. - In the|greatest pain. In the
158:1|in a give case|in a given case
158:1|of Mutraghita may|of Mutraghata may
158:2|the premonU tary|the premonitary
158:2|of a. case|of a case
158:2|bladder—accumulation? of|bladder—accumulation of
158:2|and difficulty A long|and difficulty. A long
158:2|of Bhallatafea fruit|of Bhallataka fruit
158:2|In the-Kaphaja|In the Kaphaja
158:2|become, small,|become small,
158:2|they can-grow|they can grow
158:3|concretions. Th deranged|concretions. The deranged
158:3|of ttxe locality|of the locality
# page n491: "disloged", "thence"
158:3|thus cfisloged|thus disloged
158:4|and hence it gradually|and thence it gradually
158:4|of tho abdomen|of the abdomen
158:5|in;he urinary|in the urinary
158:5|excruciating pin,|excruciating pain,
158:6|orfice of' the urethra|orfice of the urethra
158:6|(of uyine)|(of urine)
158:6|constant, and, sometimes|constant, and sometimes
# page n492 prints "sexsual"
158:6|A sexual intercourse|A sexsual intercourse
158:7|tympa'nites,|tympanites,
158:7|the colour. of oxbile, or, powdered|the colour of oxbile, or powdered
158:7|have 'been|have been
159:2|types of Pram eh a.|types of Prameha.
159:3|of Mangishtha. (yellowish|of Mangishtha (yellowish
159:3|like lard, A person|like lard. A person
159:3|passes a copious flow Whenever|passes a copious flow whenever
159:3|in Hasti Meha is|in Hasti-Meha is
159:3|factor of -Madhu meha.|factor of Madhu meha.
159:4|of -amelioration|of amelioration
159:4|into Madliu-Meha|into Madhu-Meha
159:4|AH cases|All cases
159:5|case of Maha due|case of Meha due
159:6|thus producing, the disease|thus producing the disease
159:7|regarded as ' one|regarded as one
159:9|turbid,,and|turbid, and
159:9|In Lalar Meha,|In Lala-Meha,
159:10|characterised By an|characterised by an
159:10|large size-and|large size and
159:10|is called Jvatinr. An abscess of the, present|is called Jvalini. An abscess of the present
159:10|burning sensation, recalled Alaji.|burning sensation, is called Alaji.
159:10|Masurika, white those|Masurika, while those
159:10|seeds-on the tongue in the Tatter stage of Prameba,|seeds on the tongue in the latter stage of Prameha,
159:10|Sarshapikav Abscesses|Sarshapika. Abscesses
159:10|a case of Prameba, marked|a case of Prameha, marked
159:10|a case of Prameba give|a case of Prameha give
159:10|feature? of urine|features of urine
159:10|a ease of Raktapittarn|a case of Raktapittam
159:10|in-the heart|in the heart
159:10|ar.d thickness,|and thickness,
159:10|cool things-and|cool things and
159:10|a patient! during|a patient during
159:10|or Kapbam,|or Kapham,
159:10|one person to-another.|one person to another.
159:10|are fairy developed.|are fully developed.
160:1|said r—Hear|said:—Hear
160:5|occurring n the|occurring in the
160:5|secretion., should|secretion, should
160:5|painful prognosis An|painful prognosis. An
160:5|the S-annipata type|the Sannipata type
160:5|of tlie afores aid|of the aforesaid
160:6|to afl'I intents ami purposes|to all intents and purposes
160:6|all swellings..The|all swellings. The
160:6|copious micturitions In the|copious micturitions. In the
160:6|burn, ing|burning
160:6|swelling assames|swelling assumes
160:6|fruit Ficus Indica)|fruit (Ficus Indica)
160:6|(due to' the|(due to the
160:7|type ot Vriddhi|type of Vriddhi
160:7|(Rakta Vriddhi is|(Rakta Vriddhi) is
160:7|deranged Vay'u,|deranged Vayu,
160:11|and Kapbab) it|and Kaphah) it
160:12|In the ' Vataja|In the Vataja
160:12|an cedematous|an oedematous
160:13|or Fretful sleep|or fretful sleep
160:13|this deseasc such|this desease such
160:13|invariably' Proves|invariably proves
160:13|occurs m vromftn fa found|occurs in women is found
160:13|deranged Vay'u. Pittam|deranged Vayu, Pittam
160:13|an excruciating; pain|an excruciating pain
160:14|in-her system|in her system
160:14|her abdominal' cavity|her abdominal cavity
160:14|in the mamme,|in the mammae,
160:14|aggravated Vayu-,|aggravated Vayu,
160:14|the Guhnar generated|the Gulma generated
160:14|(Vayw and Pittam),|(Vayu and Pittam).
160:14|pain m that|pain in that
160:14|a fetid., water-like, vaginal discharge, or teucorrheea.|a fetid, water-like, vaginal discharge, or leucorrhoea.
160:14|of Gtilma should|of Gulma should
160:15|appearance m the|appearance in the
160:15|the case i e., in cases|the case (i e., in cases
160:15|called A'na'ka.|called A'na'ha.
160:15|knotty, arid stone-like|knotty, and stone-like
160:15|gives-rise|gives rise
160:15|called Pratya-shthild.|called Pratya-shthila.
# ornament, not text
160:16|*|
160:7|a kind of. ring-like|a kind of ring-like
161:1|of Udaratn (Ascites). AH diseases|of Udaram (Ascites). All diseases
161:1|[Trabahini)|(Prabahini)
161:1|Apana V&yu fpneumogastric|Apana Vayu (pneumogastric
# page n507: printed "respilatory"
161:1|the respiratory centre|the respilatory centre
161:2|for fcod,|for food,
# G D R2 and page read "characterestics"
161:2|further characteristics of ascites|further characterestics of ascites
161:2|towards dedication|towards defecation
161:3|of theipatient,|of the patient,
161:7|body "in its|body in its
161:7|with El burning|with a burning
161:8|to "appear|to appear
161:9|/The abdomen|The abdomen
161:9|intestines.' Th patient|intestines. Th patient
161:10|under discussion. The-patient|under percussion. The patient
161:11|Pittaja,' Kaphaja|Pittaja, Kaphaja
# page n512: "Nidanam of chlorosis (Pandu), OEdema"
162:1|O Sushrata,|O Sushruta,
162:1|the Niddnam of chlorosis (Pdndu), (Edema|the Nidanam of chlorosis (Pandu), Oedema
162:1|skin, ajid flesh|skin, and flesh
162:1|yellow Pdndu) like|yellow (Pandu) like
162:1|called Pdndu Roga|called Pandu Roga
162:2|the dmaja type|the amaja type
162:5|body,. and|body, and
162:5|mucous,. and|mucous, and
162:6|of Kdmala|of Kamala
162:6|Kumbha Kdmali.|Kumbha Kamala.
162:6|of Hali mak.|of Halimak.
162:7|tend to. obstruct|tend to obstruct
162:7|an cedematous swelling about the locality of obstruction, 'dyspnoea,|an oedematous swelling about the locality of obstruction, dyspnoea,
162:7|to an cedematous swelling about the seat|to an oedematous swelling about the seat
162:7|serve to 'bring|serve to bring
162:8|is foundto be|is found to be
# chapter end from the Google scan, pages g515-g516
162:9|assomes m black|assumes a black
162:9|a bumiiig sensation|a burning sensation
162:9|pers-' piration,|perspiration,
162:9|emits m peculiar|emits a peculiar
162:10|assumes m grey|assumes a grey
162:10|symptoms whidi|symptoms which
162:11|An osdematous swelling may appear at the effect|An oedematous swelling may appear as the effect
162:11|an expo sure to cold|an exposure to cold
162:11|juice of BAmlUisiMm.|juice of Bhallatakam.
162:11|long pedestrian journey|long pedestrean journey
162:11|are narked bf extreme|are marked by extreme
162:11|symptoms-peculiar|symptoms peculiar
162:11|exposure 10 a breeze|exposure to a breeze
162:11|trees, aiaelliag of|trees, smelling of
162:11|cured, wUlo one|cured, while one
162:11|should tie regarded as'iacarable.|should be regarded as incurable.
# 163-165: pages g516-g524 read in full
163:1|Diianvantari said:—|Dhanvantari said:—
163:1|the Niddnam of|the Nidanam of
163:1|extent, Gcdema|extent, oedema
163:1|may -be attributed,|may be attributed,
163:1|seats of cedematous|seats of oedematous
163:1|(Vataja Pittaja,|(Vataja, Pittaja,
163:1|Sannip&taja)|Sannipataja)
163:1|deranged Vyu,|deranged Vayu,
163:2|In the '(SLtaja type|In the Vataja type
163:2|aching, piercing pain|aching, picreing pain
163:2|assume ft glossy|assume a glossy
163:2|(cattar rhal)|(cattarrhal)
163:2|the Snnipltika type|the Sannipatika type
163:2|manifest themselves in unison|manifest themeelves in unison
163:2|deranged Vftyu and|deranged Vayu and
163:2|are gon, and|are gone, and
163:2|burnlike,|burn-like,
163:2|insomnia, dyspncea,|insomnia, dyspnoea,
163:2|over bis mind|over his mind
163:2|Agni Viarpa,|Agni Viarpa.
163:2|SPLIT|The deranged Kapham, obstructed
163:2|patches of rrvidpelas by vitiatincf|patches of erysipelas by vitiating
163:2|veins, lifainents,|veins, ligaments,
163:2|oi a man oi Kanguiiiouit|of a man of sanguinous
163:2|the aggravated' Vayu|the aggravated Vayu
163:2|erysipelas, thus generated is called Granihi|erysipelas, thus generated is called Granthi
163:2|Fever, dyspncea,|Fever, dyspnoea,
163:2|deranged VSjni and|deranged Vayu and
163:3|(sloughing) yisarpa which|(sloughing) Visarpa, which
163:3|jerkjr movements|jerky movements
163:3|grey co loured|grey coloured
163:3|hot and heavy marked|hot and heavy, marked
163:3|exposes che veins|exposes the veins
163:3|Kardama Visarpd is|Kardama Visarpa) is
163:4|The Viyu,|The Vayu,
163:4|kind of erysipelas is called|kind of erysipeals is called
163:4|charac terised|characterised
163:4|deranged VSyu,|deranged Vayu,
163:4|which tn without any complicatbo may yield to meaat kroataieol|which are without any complication may yield to medical treatment,
163:4|SAoDipltika origin and emit m|Sannipatika origin and emit a
163:4|the Mannas and|the Marmas, and
163:4|internal Teina and laments, should be regarded as 11|internal veins and ligaments, should be regarded as incurable.
164:1|Dhanvaniari said:—|Dhanvantari said:—
164:1|through the Vessels|through the vessels
164:1|(cutaneous affections) Neglected|(cutaneous affections). Neglected
164:1|those localities which|those localities, which
164:1|attack the kin,|attack the skin,
164:1|body of tho patient|body of the patient
164:2|divided bto seven|divided into seven
164:2|deranged VlyUf Pittam,|deranged Vayu, Pittam,
164:2|the ViUja, PitUja, Khapaja V&ta-pittaja, Vau-Shleshmaja, Pitta-shledimaja, and Slaoi pitika types.|the Vataja, Pittaja, Khapaja, Vata-pittaja, Vata-Shleshmaja, Pitta-shleshmaja, and Sannipatika types.
164:2|Kushtluun the deranged Vt/n Pittaih and|Kushtham the deranged Vayu, Pittam and
164:2|thongfc the|though the
164:3|deranged VJlvu, is called Kapalla;|deranged Vayu, is called Kapala;
164:3|called Audumvura;' and|called Audumvura; and
164:3|deranged VSiyu and|deranged Vayu and
164:3|and Vipadikft owe|and Vipadika owe
164:3|deranged Vyu and|deranged Vayu and
164:3|(Ring worm],|(Ring worm),
164:3|PAm Shidhma|Pama Shidhma
164:3|Charmadala ilmpertigo)|Charmadala (Impertigo)
164:3|and Kikana Kushthas|and Kakana Kushthas
# 164:4-6: the Google scan has page 507 (chapter 166) twice and no page 501. Cornell lacks these leaves.
# Verse 4 ran on into page 507; verses 5 and 6 are page 507 = chapter 166, already there.
# Page 500 text from Google leaf g520, page 501 from DLI scan in.ernet.dli.2015.280084 leaf n516 (page image).
# Printed: "The disease which extensive patches" (a word such as "in" seems to be missing in print).
164:4|*|The seven types such as the Pundarika etc., are called Maha Kushthas (Leprosy). The affected patches in this disease become soft and rough. Perspiration may be entirely absent, or a kind of clammy perspiration may be felt in these localities. An itching, burning sensation in the skin, attended with complete anaesthesia and contraction of the spots, marks the premonitory stage of this desease, and the patient suffers from vanishings of sight. A large number of ulcers or patches are found to appear at a time in this disease, which become permament (refuse to be healed), and an aching pain is constantly experienced in their inside. The patches, just after their appearance, are felt rough to the touch, and the deranged Vayu, Pittam and Kaphah in these spots are extremely aggravated even at a slight exciting cause. Thinness or poverty of blood, and horrlipilation are the premonitory symptoms of all types of Kushtham. The forehead of the patient, during this stage, becomes blackish, or reddish, then dry and rough. The disease which extensive patches covered over with hairs, and attended with an excruciating pain, are found to appear in certain parts of the body, is called Kapala Kushtham, which should be considered as one of the most dreadful types of leprosy. In the type known as Audumvara, the ulcerated patches assume the colour of a ripe Audumvera (ficus Indica). They become rounded in size, attended, with pain and burning, and exude a copious discharge. They appear in detachad patches and never burst, although parasites are found to germinate in their midst. The ulcerated patches, in this disease, become thick, firm (non-shifting) and glossy, and are found to exude a red and white discharge. In the type known as Mandala Kushtham (Erythema) the pitches are found to be raised, confluent, soft and yellowish marked by an itching sensation and the germniation of parasites in their inside. The type of Kushtham in which crops of black, itching, excuding postules are found to appear on the skin is called Vicharchika. These patches become of a twaney brown colour, and are felt a little raised and rough to the touch. The type in which lepirous patches, resembling the tongue of a (Rishya) deer in colour and shape, are found to appear on theskin of the body, is called Rishyajihva, marked by the germination of large number of parasites in their inside. The type in which the skin of the patient becomes dry and rough like that of an elephant is called Charmakhyam. The type in which the patches becomes hard and shining like the scales of a fish, dry, itching, flame coloured, can not bear the least touch, and is marked by the absence of perspiration, is called Kitima (keloid tumour). In the Sidhma type, the ulcers become rough in their inside and glossy on the surface. A kind of dust-like efflorescences is obtained by rubbing these patches which are found to be extremely thin and transparent, and are felt flower-like soft to the touch, marked by the absence of perspiration.
164:5|*|
164:6|*|
164:7|Kiishtbam in which|Kushtham in which
164:7|ivith red marka being|with red marks, being
164:7|called Vip&dika. An ez eructating|called Vipadika. An excruciating
164:7|elevated distributed|elevated, distributed
164:7|deranged Vayu Pittam|deranged Vayu, Pittam
164:7|known as PSmft,|known as Pama,
164:7|known as KSkana,|known as Kakana,
164:7|the KSikana type i at|the Kakana type is at
# page g522/g523 prints "all tyes"
164:7|in ' all types of|in all tyes of
164:7|factor id each|factor in each
164:7|with the Other two|with the other two
164:7|and ' Kapham)|and Kapham)
164:7|A cases o( Kustham|A cases of Kushtham
# page g523: no new paragraph at "With the help"
164:8|deranged Vftyu and|deranged Vayu and
164:8|^|
164:9|a markt-d deterioration|a marked deterioration
164:9|disqualifyingbim to dis charge|disqualifying him to discharge
164:10|are Donbleeding,|are non-bleeding,
164:10|deranged VSyu,|deranged Vayu,
164:10|the VAtajm type|the Vataja type
164:10|copper-colouredi like|copper-coloured, like
164:10|patches be t:ome|patches become
164:10|organic prin ciples|organic principles
164:10|and KilSLsa (Psoriasis)|and Kilasa (Psoriasis)
164:10|Cases of KiUsa|Cases of Kilasa
165:1|said:-Bodily|said:—Bodily
165:1|varities of parasitesj|varities of parasites,
# page g525: "Kotha"
165:2|(Kotka) and Itches Kandu).|(Kotha) and Itches (Kandu).
165:2|like. newly|like newly
165:2|the Antrada, (Gnawer|the Antrada (Gnawer
165:2|(encom passer|(encompasser
165:2|(Darbha flower;|(Darbha flower)
165:2|bloodcarrying. vessels,|blood-carrying vessels,
165:2|as Kes'dda (hair-eater), Romavidhvansa|as Kes'ada (hair-eater), Roma-Vidhvansa
165:2|and Mdtri|and Matri
165:3|sensation -about|sensation about
166:1|( Vita-Vyddhi).|(Vata-Vyadhi).
166:1|lord af created beings)|lord of created beings),
166:1|pervading one).|pervading one)
166:1|(Dealtb)|(Dealth)
166:2|[Prdkrita and|(Prakrita and
166:2|Niddnam. (.(Etiology),|Nidanam (Etiology),
166:2|the Prdkrita Karma (physiological|the Prakrita Karma (physiological
166:2|of Vdta Vyddhi (diseases|of Vata Vyadhi (diseases
166:2|this Prdkrita Karma.|this Prakrita Karma.
166:2|principle of the organism|principle of the Organism
166:3|Vdta Vyddhi located|Vata Vyadhi located
166:3|skin.; The body|skin. The body
166:3|and vertebraa? becomes|and vertebraae becomes
166:3|abortion or" miscarriage|abortion or miscarriage
166:3|of Vdta Vjadhi,|of Vata Vyadhi,
166:3|atrophy-Lying|atrophy. Lying
166:3|breaking er skin|breaking of skin
166:4|A'kskepaka|A'kshepaka
166:4|enraged V&yu,|enraged Vayu,
166:4|templar bones and|templar bones, and
166:5|diseases to' cure|diseases to cure
166:5|his heart" and|his heart and
166:7|deposits-on tne teeth|deposits on the teeth
166:7|bending ot the|bending of the
166:7|fits ot vertigo|fits of vertigo
166:7|enraged Vfiyu in|enraged Vayu in
166:8|an oveiloud tone|an overloud tone
166:8|local Vdyu,|local Vayu,
166:8|one aa Ekanga|one as Ekanga
166:9|flow of Wood|flow of blood
166:9|by several' authorities|by several authorities
166:9|called Sarvdnga Roga.|called Sarvanga Roga.
166:9|which are] due|which are due
166:9|called Danddpat&naka.|called Dandapatanaka.
166:9|arms ate lost|arms are lost
166:9|called Avavdhuka|called Avavahuka
166:10|of. their|of their
166:10|type of V&ta Vyddhi|type of Vata Vyadhi
166:10|called Kaliya Khanja.|called Kalaya Khanja.
166:10|it as V&hya Vatam.|it as Vahya Vatam.
166:10|Kantakam,|Kantakam.
166:10|deranged Vayu. and|deranged Vayu and
166:10|lower, limbs,|lower limbs,
166:10|called Pddaharsha.|called Padaharsha.
167:1|the Niddnam of|the Nidanam of
167:1|as Vita Raktam.|as Vata Raktam.
167:1|of Vdta-Raktam.|of Vata-Raktam.
167:1|aforesaid causes; ftrst|aforesaid causes, first
167:1|preexisting blear,|preexisting ulcar,
167:1|of Vita-Raktam.|of Vata-Raktam.
167:2|the V&taja type|the Vataja type
167:2|in -the affected|in the affected
167:3|The" swelling|The swelling
167:4|Kapbaja types|Kaphaja types
167:5|epileptic, fits,|epileptic fits,
167:5|curable, "while|curable, while
167:5|palliative treatment Cases of Vata-Raktam of which|palliative treatment. Cases of Vata-Raktam of which
168:1|HEAR me,|Hear me,
168:1|pustular eruptions, In the|pustular eruptions. In the
168:1|of ptrstular|of pustular
168:1|to-appear|to appear
168:1|to tbe vitiation|to the vitiation
168:2|called Maha. Saushira.|called Maha Saushira.
168:2|deranged bloody Pittam|deranged blood, Pittam
168:2|and ir Which the gums|and in which the gums
168:2|the-deranged' blood|the deranged blood
168:2|The disease" in which|The disease in which
168:2|the gums. attended|the gums, attended
168:3|called Krirni Dantaka.|called Krimi Dantaka.
168:3|Kaphah and VAyu.|Kaphah and Vayu.
168:3|the deranged VAyu, by|the deranged Vayu, by
168:3|of the VAyu and|of the Vayu and
168:3|(Kapdla).|(Kapala).
168:4|deranged VAyu, the tongue|deranged Vayu, the tongue
168:4|to the actionof|to the action of
168:4|the throne of a|the throns of a
168:5|super vene.|supervene.
168:6|and Kaphali should|and Kaphah should
168:6|of ajjujube-stone,|of a jujube-stone,
168:6|the cesophagns,|the oesophagus,
168:7|called Shiliyu.|called Shilayu.
168:7|called (talaugha.|called Galaugha.
168:8|(SarvasaraV|(Sarvasara).
168:8|Vrinda, Shataghni, Vidart|Vrinda, Shataghni, Vidari
169:1|NOW hear me,|Now hear me,
169:1|the Nidanajtn of|the Nidanam of
169:1|sensation "therein which)|sensation therein which
169:1|Karna-shula --tOigia).|Karna-shula (Otalgia).
169:2|of the' Pittam|of the Pittam
169:2|called Puti-karnarn.|called Puti-karnam.
169:4|deranged and aggravated Viyu|deranged and aggravated Vayu
169:4|is Attributed to|is attributed to
169:4|called Duhkhavardlianam,|called Duhkhavardhanam,
169:5|engendered [through the|engendered through the
170:1|(Pratisyiya) should|(Pratisyaya) should
170:1|which the Vciyu aggravated|which the Vayu aggravated
170:1|is called Nasap&ka.|is called Nasapaka.
170:1|the rectum of the nostrils|the septum of the nostrils
170:1|difficulty;of|difficulty of
170:1|immaturejstage|immature stage
170:1|distinct, andthe|distinct, and the
170:1|the very 6af the|the very day the
170:1|brought oil after|brought on after
170:1|aggravation ofjthe|aggravation of the
170:3|Cases of Pratis'yiya, whether|Cases of Pratis'yaya, whether
170:3|a Sinnipitika origin. The type of Pratis'yiya|a Sannipatika origin. The type of Pratis'yaya
170:3|Dushta (bad) Pratis'yiya (catarrh)|Dushta (bad) Pratis'yaya (catarrh).
170:3|Rakta- Pratis'yiya the|Rakta-Pratis'yaya the
170:3|those of Dushta Pratis'yiya type|those of Dushta Pratis'yaya type
170:3|discharge in Dushta Pratis'yiya (Rakta Pratis'yiya according|discharge in Dushta Pratis'yaya (Rakta Pratis'yaya according
170:3|chronic cased of Pratis'yiya|chronic cases of Pratis'yaya
170:3|of cedematous swellings|of oedematous swellings
171:1|eye.-;.|eye.
171:1|extremely healed|extremely heated
171:1|sleep br wakefulness|sleep or wakefulness
171:1|ingestitiri|ingestion
171:1|urination Or|urination or
171:1|or irt anger|or in anger
171:1|o'ver-fatiguing|over-fatiguing
171:1|Vltaja|Vataja
171:1|eyeaj relief|eyes, relief
171:1|contact,- he rt viness|contact, heaviness
171:1|Jachfymation|lachrymation
171:2|of ' Abhishyanda|of Abhishyanda
171:2|and Iachrymation is|and lachrymation is
171:2|diminished, Iachrymation|diminished, lachrymation
171:2|heat, Iachrymation|heat, lachrymation
171:2|swelling, Iachrymation|swelling, lachrymation
171:2|Pikka|Pakka
171:2|enrage-ment|enragement
171:3|regarded a incurable|regarded as incurable
171:3|to Destroy the? eye-sight|to Destroy the eye-sight
171:3|( attended|attended
171:3|illusions, result|illusions result
171:3|[afflicted, to,|afflicted, to
171:3|objectsappear|objects appear
171:3|ear-less'|ear-less
171:3|tajthe|to the
171:3|ofathe|of the
171:3|ybile|while
171:3|principlesextend|principles extend
171:3|patient 80 long|patient so long
171:4|Pittaja. form|Pittaja form
171:4|tbe blood|the blood
171:4|sparks of fire, flies, and rays|sparks of fire-flies, and rays
171:4|V&taja|Vataja
171:4|Pariml&yi|Parimlayi
171:4|Viyu;|Vayu;
171:6|-of slow|of slow
171:6|lotus-petab|lotus-petals
171:6|AdhimcLnsdrmas|Adhimansarmas
171:6|patch of" rice-paste|patch of rice-paste
171:6|'Nets|Nets
171:6|Sirdjilas|Sirajalas
171:6|Silaja Pidakas|Siraja Pidakas
171:6|Valisas|Valasas
171:6|and Suppuration|and suppuration
171:6|lacltrymial|lachrymial
171:6|places' of|places of
171:6|P'uyasriva|P'uyasrava
171:6|sw-lling|swelling
171:6|whiteco!oured|white-coloured
171:6|S'leshma-SraVa|S'leshma-Srava
171:6|A thin',|A thin,
171:6|tire m'eeting|the meeting
171:6|sclerot'ic is' called Parvaui|sclerotic is called Parvani
171:6|folds of$.he eyelids|folds of the eyelids
171:6|grarlully|gradually
171:7|the eyelids',|the eyelids,
171:7|resembling;|resembling
171:7|filled With|filled with
171:7|jlairij|pain,
171:7|are Called Pothakis|are called Pothakis
171:7|Vartma-Sharkaraa,|Vartma-Sharkaras,
171:7|Suit and copper|Soft and copper
171:7|eye lids, attended|eye-lids, attended
171:7|aching pain; are|aching pain, are
171:7|Vartma- Vandhaka|Vartma-Vandhaka
171:7|become Soft, and ted or coppercolouredj|become soft, and red or copper-coloured,
171:7|Klishta-Vartrriaka|Klishta-Vartmaka
171:7|S'yava- Vartma|S'yava-Vartma
171:7|of Ihe|of the
171:7|be'coffie|become
171:7|Nimesha'|Nimesha
171:8|on tire exterior|on the exterior
171:8|get. into|get into
171:8|S&nnipatika|Sannipatika
172:1|S'iro roa.|S'iro roga.
172:1|Viyu,|Vayu,
172:1|a"pain|a pain
172:1|Sa.nnipa.tika|Sannipatika
172:1|para.-ites|parasites
172:2|of. fire-churning|of fire-churning
172:2|(Arani),|(Arani).
# page: succom-/bing
172:2|succors bing|succombing
173:1|Nidinam|Nidanam
173:1|As,rigdara|Asrigdara
173:1|in ],the limbs|in the limbs
173:1|Pilttam,|Pittam,
173:1|the-deranged|the deranged
173:1|slimy!,|slimy,
173:1|in colour, In the|in colour. In the
173:1|and assumes, a|and assumes a
173:1|super-- vene|supervene
173:1|discharge is. frothy|discharge is frothy
# page prints "ragarded"
173:1|should be regarded as incurable, and a physician!|should be ragarded as incurable, and a physician,
173:2|recognised'in'practice,|recognised in practice,
173:2|unwholesome'food,|unwholesome food,
# closing bracket faint or missing on page
173:3|(bleeds, attended|(bleeds), attended
173:3|of the Vagina while|of the Vagina), while
173:3|disease Known as|disease known as
173:3|Kaphah: A woman|Kaphah. A woman
173:4|'.aggravated|aggravated
173:4|ofapus,and|of pus and
173:4|la the Kapllaja|In the Kaphaja
173:4|by atl itching|by an itching
173:3|Vdmini|Vamini
173:3|Yoni-roga should, be|Yoni-roga should be
174:1|hear rrte,|hear me,
174:1|discourse ort the Nidanarri|discourse on the Nidanam
174:1|tend v to|tend to
174:1|excessively hot or|excessively hot, or
174:1|which is Ushered|which is ushered
174:1|enraged VAyu,|enraged Vayu,
174:1|obstructed across" the|obstructed across the
174:1|its arched: neck|its arched neck
174:1|Pratikhura, Parigha and|Pratikhura, Parigha, and
174:1|Sankilaka.- The|Sankilaka. The
174:1|hands and. the head|hands and the head
174:1|the bloated, condition|the bloated condition
175:1|hear rne,|hear me,
175:1|of 'diseases|of diseases
175:1|Sutiki Roga|Sutika Roga
175:2|bodily VAyu,|bodily Vayu,
175:2|cedematous|oedematous
175:2|diarrhcea|diarrhoea
175:2|viz-,|viz.,
175:2|cedema,|oedema,
175:2|in w eak|in weak
175:3|the mammas,|the mammae,
176:1|milk,] vitiatedby|milk, vitiated by
176:1|hoarseness,.emaciation,|hoarseness, emaciation,
176:1|stool.jurine|stool, urine
176:1|child sucking; breast-milk|child sucking breast-milk
176:1|of-any|of any
176:1|Sa.nnipa.tika|Sannipatika
176:1|Profuse teats|Profuse tears
# page prints "foood"
176:1|for fcxood|for foood
176:1|incarcerated', about|incarcerated about
176:1|parallel to. the|parallel to the
176:1|about the leaves of infants|about the pelves of infants
176:2|Andhaputana',|Andhaputana,
177:1|of.Upadansa|of Upadansa
177:1|secrete al thick|secrete a thick
177:1|mr-dical|medical
177:2|elongated-by|elongated by
177:2|suffer fiom|suffer from
177:2|Vayu and Kaphabt|Vayu and Kaphah,
177:2|pea-st-eds|pea-seeds
177:2|of f.l e enraged|of the enraged
# page prints "appaer"
177:2|are found to appear on the penis|are found to appaer on the penis
177:2|Kumbhikis.|Kumbhikas.
177:2|Pushknrika|Pushkarika
177:3|ar e called|are called
177:3|V&yu.|Vayu.
177:3|Tvakap&ka|Tvakapaka
177:3|crop Up on|crop up on
177:3|its baing|its being
177:3|organ becomes, shrivelled|organ becomes shrivelled
177:3|incurable. impotency|incurable. Impotency
177:3|congress with, a woman whom' one|congress with a woman whom one
177:3|that morgan to respond to-, the|that organ to respond to the
177:3|are casej which|are cases which
177:3|suppression or erotic|suppression of erotic
177:3|such as-absence|such as absence
# printer's ornament, not text
177:4|*|
147:2|loss of appetite,'|loss of appetite,
156:6|cedematous swelling|oedematous swelling
162:3|and the ' premonitory|and the premonitory
163:2|in the limbs),and|in the limbs), and
168:3|the deranged Viyu and Pittam|the deranged Vayu and Pittam
173:1|V&taja|Vataja
# reader E: chapters 178-215
178:1|redness of tjie eyes|redness of the eyes
# page n566: conjuctivae (ae ligature)
178:1|conjuctivse|conjuctivae
178:1|attack of Masuriki (small-pox)|attack of Masurika (small-pox)
178:1|Pittaja type of Masuriki a|Pittaja type of Masurika a
178:1|cough; fever|cough, fever
178:2|Tvakgata Masurijjia|Tvakgata Masurika
# page n567: "The cuticles of these"
178:2|The articles of these|The cuticles of these
178:2|small gised|small sized
178:3|Kapha h combined|Kaphah combined
178:4|wbeeeimg|wheezing
178:4|breathing through, the mouth|breathing through the mouth
# page n568: oe ligature
178:4|cedematous|oedematous
179:1|Ajagallikas- They|Ajagallikas. They
179:1|action of tho deranged|action of the deranged
179:1|six 'pustules|six pustules
179:1|Vayu aijd Pittam|Vayu and Pittam
179:1|called Gandha maid.|called Gandha mala.
179:1|resembling a Vidariki in shape|resembling a Vidarika in shape
# page n570: "femoral"
179:1|temporal regions|femoral regions
179:1|Sannipitika origin|Sannipatika origin
179:1|called Padadan.|called Padadari.
179:1|painful cxyma|painful exyma
179:1|called Jutumanit (males).|called Jutumanis (moles).
179:1|called Nyachchlias (Chlasma)|called Nyachchhas (Chlasma)
179:1|glanrpenis|glan-penis
179:1|recourse to. the prepuce|recourse to the prepuce
179:1|Niruddha-prakisha|Niruddha-prakasha
179:1|This diseases called|This disease is called
179:1|anus oa infants|anus of infants
179:1|called Padmini Kantakas (Lupus),|called Padmini Kantakas (Lupus).
180:2|is) produced|is produced
180:2|the fact of. the|the fact of the
180:2|Bliagandara|Bhagandara
180:2|Unmirgi. A sore|Unmargi. A sore
180:2|is called Unmirgi.|is called Unmargi.
180:2|Bhaganrlara|Bhagandara
180:2|Biragandara|Bhagandara
# page n573: "Nadi Vrana (sinus)"
180:3|of Nidi Vana|of Nadi Vrana
180:3|in tlir sinuses|in the sinuses
180:3|in the ' day|in the day
180:3|type of Nidi Vrana|type of Nadi Vrana
180:3|and 'ire marked|and are marked
180:3|ehurned-like|churned-like
181:1|Nidariam|Nidanam
181:2|(cedertia)|(oedema)
181:2|trees,(lit,|trees, (lit,
181:2|metallic pdisori.|metallic poison.
181:3|weapon,is|weapon, is
181:4|(Hooded owes)|(Hooded ones)
# page n575: "hybridisation"
181:4|by horripilation, and|by hybridisation, and
181:4|symptoms c-f the|symptoms of the
181:7|etc,.|etc.
181:7|Adhidania|Adhidanta
181:7|Lodged. in the marrow|Lodged in the marrow
# page n577: no period after "system)"
181:7|system). it engenders|system) it engenders
181:8|loss bf flesh, cedematous|loss of flesh, oedematous
181:8|dyspntea|dyspnoea
181:8|mark (he stage|mark the stage
181:8|cutaneous affection.-,|cutaneous affections,
181:8|and dayrsleep|and day-sleep
181:8|such pases of|such cases of
181:9|rubbings qf their|rubbings of their
181:9|vehicles put of|vehicles out of
181:10|(Kama dhenuj.|(Kama dhenu).
181:10|that insulted, sage|that insulted sage
181:10|called Luts. Lutas|called Lutas. Lutas
181:10|called Irom the|called from the
181:10|etc., prpve fata!,|etc., prove fatal,
181:11|cedematous swellings, 'colic,|oedematous swellings, colic,
181:11|A bite" by a domestic|A bite by a domestic
181:11|the Stliagika species|the Sthagika species
181:11|fever, etc,.|fever, etc.
181:11|his svstem|his system
182:1|the Nidinam of|the Nidanam of
182:2|skin -of the|skin of the
182:2|Pittaja 'form|Pittaja form
182:3|(Hernia) ar brought|(Hernia) are brought
182:3|Antra- Vriddhi|Antra-Vriddhi
182:3|of locations. la the|of locations. In the
182:3|ripe Audanwara fruit|ripe Audamvara fruit
# page n582: Manyas; "deranged Vayu, the swelling"
183:1|the Many&s|the Manyas
183:1|deranged Viyu, the|deranged Vayu, the
183:1|presence ofa little|presence of a little
183:1|face of, the patient|face of the patient
183:1|and afflicted, with|and afflicted with
183:1|limbs-and|limbs and
183:1|as v' beyond|as beyond
183:2|and KapKar are|and Kaphah are
183:2|followed by frsh crops|followed by fresh crops
183:3|deranged Vayu ate, by|deranged Vayu etc., by
183:3|blood, tat and|blood, fat and
183:3|give-rise|give rise
183:3|being churned' about|being churned about
183:3|and secrete a kind of thin|and secretes a kind of thin
183:3|In the, Pittaja|In the Pittaja
183:3|a reddish? or|a reddish or
183:3|transparent, hot' fluid|transparent, hot fluid
183:3|glandular swelling, becomes|glandular swelling becomes
183:3|is-experienced|is experienced
183:3|of Granthi,. which|of Granthi, which
183:3|veins and nerves. and|veins and nerves and
183:3|them up-Such|them up. Such
183:3|called Slraja Granthis (varicose veins,.|called S'iraja Granthis (varicose veins,
183:4|Vayu, Pittam-, etc.,.|Vayu, Pittam, etc.,
183:4|large siaed,|large sized,
183:4|(Arvudas)i. The several types-of|(Arvudas). The several types of
183:4|blood, flesh-, and|blood, flesh, and
183:4|brought about through, the|brought about through the
183:4|O Sushmta,|O Sushruta,
183:5|partial suppuration They|partial suppuration. They
183:5|a kind tl firm|a kind of firm
183:5|the de-Tanged Vayu|the deranged Vayu
183:5|of flesh-, should|of flesh, should
183:5|of medicine, Suppuration|of medicine. Suppuration
184:1|O Suahruta,|O Sushruta,
184:1|Driraking of|Drinking of
184:2|act-of vomiting|act of vomiting
184:3|otherjwaste|other waste
184:3|deranged and aggravated Viyu,|deranged and aggravated Vayu,
184:3|dyspncea, and|dyspnoea, and
184:3|repugnance for food.,|repugnance for food,
# page n589: known as " wine's-burning."
184:5|known as" wine's-burning."|known as "wine's-burning."
184:5|bihoi.9 fever|bilious fever
184:5|symptoms-of|symptoms of
184:5|in the body' which|in the body which
185:1|etc,.|etc.
185:3|matters of diagnosis, Shivering|matters of diagnosis. Shivering
186:1|Mudgapulse, et.,|Mudgapulse, etc.,
186:1|talk aie the|talk are the
186:2|and conies on|and comes on
186:3|heat or to, the sun|heat or to the sun
186:4|the Kapliah should|the Kaphah should
186:4|(Kaplija Shula)|(Kaphja Shula)
186:4|Thi-; disease|This disease
186:5|in tlje intestines|in the intestines
186:5|the st-veral actions|the several actions
# page n595: "proceess" as printed
186:6|called ParincLma Shula|called Parinama Shula
186:6|of the progress of digestion|of the proceess of digestion
186:6|the agency' of those|the agency of those
186:6|type of Gastrdlgia.|type of Gastralgia.
187:1|Dhanvanfari said:—-Now|Dhanvantari said:—Now
187:1|somewhat Resembles|somewhat resembles
187:1|v hich, when|which, when
187:1|in a strong and, clearer|in a stronger and clearer
188:1|Dhanvantari said;—Now|Dhanvantari said:—Now
# page n598: "distate" printed both times
188:1|with a distaste for food, cutaneous|with a distate for food, cutaneous
188:1|lassitude with a distaste for food|lassitude with a distate for food
188:1|An un gratified thirst|An ungratified thirst
188:3|catarrh with, a burning|catarrh with a burning
189:1|discourse' on|discourse on
189:1|cut (Chhinna). Incised (Bhinna), Pierced' (Viddha)|cut (Chhinna). Incised (Bhinna), Pierced (Viddha)
189:1|Pichchhitam thrashed)|Pichchhitam (thrashed)
189:1|fins-topped|fine-topped
189:1|body-with|body with
189:1|copious -perspiration|copious perspiration
189:1|and an. excruciating|and an excruciating
189:1|that 'have been|that have been
189:1|epileptic, fits, Urdhavata, pair and|epileptic, fits, Urdhavata, pain and
189:1|as their; exciting|as their exciting
189:1|concerted action'of|concerted action of
189:1|hard to cure- An|hard to cure. An
189:1|pain, '.the incidental|pain, the incidental
189:1|'.cough,|cough,
190:2|an ertciied stale of mind|an excited state of mind
190:2|Raphaja ulcers|Kaphaja ulcers
190:2|greyish colour, They|greyish colour. They
190:2|a-sensation of|a sensation of
191:1|(Bhagna's),|(Bhagnas),
191:1|Vivartitarn (Retroversion)|Vivartitam (Retroversion)
191:1|bone-ahafts|bone-shafts
191:1|(Kanda-Bbagnas)|(Kanda-Bhagnas)
191:1|Chhallika. (splintered)|Chhallika (splintered)
191:3|each sicje of|each side of
191:3|of the Vivartitani type|of the Vivartitam type
191:3|Adhahksbiptam|Adhahkshiptam
191:4|twelvedifferent|twelve different
191:4|which Kinder the|which hinder the
191:4|or plintering.|or splintering.
# page n630: "Dhanvatari" and "threapeutics" as printed
195:1|on the therapeutics of|on the threapeutics of
# page n630: "vagnia" printed both times
195:1|and in the vagina, and|and in the vagnia, and
195:1|Pancha-pallavas, Yashtj,|Pancha-pallavas, Yashti,
195:1|leucorrhcea. Java, flowers|leucorrhoea. Java flowers
195:1|measure ot Jyotishmati|measure of Jyotishmati
195:1|Chjtrakam pasted|Chitrakam pasted
195:1|Anjanaand Abhayi taken|Anjana and Abhaya taken
195:1|arrest tie catamenial|arrest the catamenial
195:1|Plasters of Pitha, Langali, Apamlrga,|Plasters of Patha, Langali, Apamarga,
195:1|Aruna, and, Kutaja|Aruna, and Kutaja
195:1|Mitulunga and honey|Matulunga and honey
# page n631: "decotion", "deseases" as printed
195:1|bath in a decoction of|bath in a decotion of
195:1|and Udicbyl proves|and Udichya proves
195:1|beneficial in diseases due|beneficial in deseases due
195:1|white Varsh&bhu|white Varshabhu
195:1|disease and decay? is|disease and decay, is
195:1|R&sna|Rasna
195:1|Vidiri, Amrita|Vidari, Amrita
195:1|a Shat&vari-paste|a Shatavari-paste
195:1|and a hal'p Pala|and a halp Pala
195:1|of Shativari and|of Shatavari and
195:2|*|
196:1|Dhanvantarr said|Dhanvantari said
196:1|consists of Sh&li,|consists of Shali,
196:1|Shringatakarn,|Shringatakam,
196:1|TAla, and Kushmindam.|Tala, and Kushmandam.
196:2|Amla-Iona|Amla-lona
196:3|Mulakam. Devadaru|Mulakam, Devadaru
196:3|vermifuginous agents. reduce|vermifuginous agents, reduce
196:3|Varunakam, -Nimva,|Varunakam, Nimva,
196:3|the excrementitious matter|the excrementitous matter
196:3|in ulcers, Exclusively|in ulcers. Exclusively
196:3|kinds of Vala.,|kinds of Vala,
196:3|Shat&vari, Agnimantha|Shatavari, Agnimantha
196:3|Shvadanshtra,- Eranda|Shvadanshtra, Eranda
196:3|the deranged Viyu, and|the deranged Vayu, and
196:3|Shatapuohpi,|Shatapushpi,
196:3|deranged Pifctam,|deranged Pittam,
196:3|separately given [to patients|separately given to patients
196:3|of the [deranged Vayu|of the deranged Vayu
196:3|Kapham, ' or in those|Kapham, or in those
197:1|of Kantakari. and|of Kantakari and
197:1|Chitrakam, Vali, Nirgundi|Chitrakam, Vala, Nirgundi
197:1|Punarnavi, Guduchi|Punarnava, Guduchi
197:1|hundred Val&s|hundred Valas
197:1|Manjishthi,|Manjishtha,
197:1|as Rljaballabham,|as Rajaballabham,
197:1|the deranged Viyu,|the deranged Vayu,
197:1|the Allowing drugs|the following drugs
197:1|Devad&ru, Maim,|Devadaru, Mansi,
# page n639: "Hanch backs", "enargement" as printed
197:1|dwarfsr maimed|dwarfs, maimed
197:1|Vyanga of Kushtham|Vyanga or Kushtham
197:1|the enlargement of|the enargement of
197:1|of ' from diseases|or from diseases
197:1|viz., Shativarr,|viz., Shatavari,
197:1|Vala:, V&saka,;|Vala, Vasaka,
197:1|Yashtbika,|Yashthika,
197:1|Trivrit, PSthi,|Trivrit, Patha,
197:1|called Chftxa' kadyam|called Chitrakadyam
197:1|Sarala, I I Indra-Varuni|Sarala, Indra-Varuni
197:1|gentle fife|gentle fire
197:1|called Ajamoda' Tailam|called Ajamoda Tailam
197:1|this Ajamoda' oil|this Ajamoda oil
198:1|Suta said:—-|Suta said:—
# page n640: "Hara." then a new speaker line "Hari said:—"
198:1|Hara-Hari said;—O|Hara. Hari said:—O
198:1|SPLIT|Hari said
198:1|the Va'taja type, A decoction|the Vataja type. A decoction
198:1|and DaralabhdL taken|and Duralabha taken
198:1|milk,proves|milk, proves
199:1|Kushtham, and Murd,|Kushtham, and Mura,
# page n642: "admixuture", "scalf" as printed
199:1|the admixture of cow's|the admixuture of cow's
199:1|to the scal impart|to the scalf impart
200:1|said:--The|said:—The
200:1|Shobhin janam|Shobhanjanam
200:1|un doubtedly|undoubtedly
200:1|to the 'eyes|to the eyes
200:1|Patalam ".and|Patalam and
200:1|and Vidari roots|and Vadari roots
200:1|with Kanjlkam|with Kanjikam
200:1|andapplied|and applied
200:1|Anjanam eye-salve) applied|Anjanam (eye-salve) applied
200:1|Om, Urn, Um, Sara, Krirn,|Om, Um, Um, Sara, Krim,
200:1|of Yilvakam,|of Vilvakam,
200:1|Pippali, Taaram,|Pippali, Tagaram,
200:1|and Chakrika. pasted|and Chakrika pasted
200:1|consi ting|consisting
200:1|Kushtham, Eli, Yashthikam|Kushtham, Ela, Yashthikam
200:1|Dhinyakam and honey|Dhanyakam and honey
200:1|i° cases|in cases
200:1|Shiiisha|Shirisha
200:1|extinction. of worms|extinction of worms
200:1|vjith|with
200:1|be [applied|be applied
200:1|yellow, colour|yellow colour
200:1|goat's milk' and|goat's milk and
200:1|the '. lord|the lord
200:1|deranged VAyu.|deranged Vayu.
200:1|fever 'with/ a|fever with a
200:1|with 'powdered|with powdered
200:1|cow-dung, 'taken|cow-dung, taken
200:1|fever cf contaminated|fever of contaminated
200:1|and Bballatakam|and Bhallatakam
200:1|with Ashvagandha. Mulakam|with Ashvagandha, Mulakam
200:1|juice of; the roots, of|juice of the roots of
200:1|and Tagaram. taken|and Tagaram, taken
200:1|Asthi-Smharakam|Asthi-Samharakam
200:1|Sarja rasa prove. beneficial|Sarja rasa prove beneficial
200:1|Sesame-oil saturated. with|Sesame-oil saturated with
200:1|angina, pectoris|angina pectoris
200:1|and arrow, wounds|and arrow wounds
200:1|of Arnra-roots,|of Amra-roots,
200:1|their adhesion and, asepsision|their adhesion and asepsision
200:1|the Bengal, edition|the Bengal edition
200:1|and M.ulakam, pasted with waster. The expressed, juice|and Mulakam, pasted with water. The expressed juice
200:2|the expressed; juice|the expressed juice
200:2|Shuntbi,|Shunthi,
# page n648: "Arka"
200:2|Aparajita, Arfya,|Aparajita, Arka,
200:2|enthralling the! hearts|enthralling the hearts
200:3|burn "that nest|burn that nest
200:3|The ashes of this: burnt|The ashes of this burnt
200:3|crows. ® Hara,|crows. O Hara,
200:3|consisting °f goat's|consisting of goat's
200:3|a Langalika. bulb|a Langalika bulb
200:3|hand, [or smears|hand, or smears
200:3|sure to"break|sure to break
200:3|Triphala., Arjuna, Bhallatakam, i Shirisham|Triphala, Arjuna, Bhallatakam, Shirisham
201:1|Om, Hari, Hari, SvabL|Om, Hari, Hari, Svaha.
201:1|hypnoti-ed|hypnotised
201:1|Sh&kotaka|Shakotaka
201:1|Gorochond|Gorochona
201:1|forehead Composed of|forehead composed of
201:2|Tvarita, ihe repository|Tvarita, the repository
201:2|Mahisugandhika|Mahasugandhika
# page n652: footnote mark after "husband."
201:2|no other husband Clumps of.Brahmadandi|no other husband. Clumps of Brahmadandi
201:2|in-the manner|in the manner
201:2|ChaniJrakala|Chandrakala
201:2|differ ent days of a light|different days of a light
201:2|composed of Rbchona,|composed of Rochona,
201:2|together With water|together with water
201:2|obedience r)f sons|obedience of sons
# page n654: "Rakta-" at line end
202:1|Rakta. Chandanam|Rakta-Chandanam
202:1|vaginal eneraetas,|vaginal enemetas,
202:1|Kushtham, Da.ru,|Kushtham, Daru,
202:1|combina-' tion|combination
203:1|make this-compound|make this compound
203:1|in thiswofld as|in this world as
203:1|to the mule re-productive|to the male re-productive
203:1|composed of Gorochart (ox-gall)|composed of Gorochana (ox-gall)
203:1|Vach&, Mansi|Vacha, Mansi
203:2|a compound' consisting of Sarsliapa,|a compound consisting of Sarshapa,
203:2|a compound' consisting of Arjuna|a compound consisting of Arjuna
203:2|Savjarasa,|Sarjarasa,
203:2|Sauviram. and|Sauviram, and
203:2|of a-woman,|of a woman,
204:1|Hart said|Hari said
204:1|butter,. honey,|butter, honey,
204:1|copper vessel' relieve|copper vessel relieve
204:1|flowers-applied|flowers applied
204:1|Pushpan&sha|Pushpanasha
204:1|Vacha, Kishtham,|Vacha, Kushtham,
204:1|Manahshili: pasted|Manahshila pasted
204:1|catarrh and" acute|catarrh and acute
204:1|solution of Lakshi forms|solution of Laksha forms
204:1|Take Suoha,|Take Sudha,
205:1|enabled toehold fire|enabled to hold fire
205:1|Mustam Mari-cham or|Mustam Maricham or
205:1|five -red flowers|five red flowers
205:1|her own Wood,|her own blood,
205:1|constipa-of the bowels|constipation of the bowels
205:1|runs as Orn,|runs as Om,
205:1|an errhine ait as|an errhine act as
205:1|and Cliandana taken|and Chandana taken
205:1|compound ot Harit&lam,|compound of Haritalam,
205:1|I rikatu-powders|Trikatu-powders
205:1|Mdk taken|Milk taken
205:1|arrest hasmorrhage.|arrest haemorrhage.
205:1|pasted Atarushakatn roots|pasted Atarushakam roots
206:1|Vachi, and Patlia,|Vacha, and Patha,
206:1|anddd to it|and add to it
# page n660: "haemorhhage" as printed
206:1|of liaemorhhage|of haemorhhage
206:1|Shankhapuslipi,|Shankhapushpi,
206:1|Sarva Vyidhin (all|Sarva Vyadhin (all
206:1|Kushtham. Karkatam|Kushtham, Karkatam
206:1|Vicharcliika|Vicharchika
207:1|of Pathya' taken|of Pathya taken
207:1|Abhayd taken|Abhaya taken
207:1|Triphali-decoctions|Triphala-decoctions
207:1|Yava-Kshdram|Yava-Ksharam
207:1|Shobh&njanan,|Shobhanjanan,
207:1|Namast6 Isha|Namaste Isha
207:1|The purification of the organs|The lubrication of the organs
207:1|Vikarsliini|Vikarshini
207:2|into silver, Now|into silver. Now
207:2|of Langalika. is|of Langalika is
207:2|the-powders of the close of|the powders of the cropse of
207:2|rat pastr-d together|rat pasted together
207:2|and administert-d through|and administered through
207:2|with KAnjikam|with Kanjikam
207:2|Aratnika. roots|Aratnika roots
207:2|Aparajita. roots|Aparajita roots
208:2|members ol the softer|members of the softer
208:2|forehead bya man|forehead by a man
208:2|of A-ihvagandha,|of Ashvagandha,
208:2|Mahau- 'shadham|Mahaushadham
208:3|composed of Haridri, Tandulam|composed of Haridra, Tandulam
208:3|together vvith Siktham|together with Siktham
208:3|Triphate, Ahaktam,|Triphala, Alaktam,
208:3|Haridra. Anilakam|Haridra. Amlakam
208:3|forms of ccular|forms of occular
209:1|A decoction of GohaTikl roots|A decoction of Gohalika roots
209:1|urine.' Tl e same docoction|urine. The same docoction
209:1|mixed w ith the|mixed with the
209:1|M&lati roots|Malati roots
209:1|Haridia., and Chitrakarn|Haridra, and Chitrakam
209:1|fistula in an",|fistula in ano,
209:1|soak Haridr& with|soak Haridra with
209:1|such Haridr&s pasted|such Haridras pasted
209:1|cases of rect d haemorrhoids|cases of rectal haemorrhoids
209:1|composed of Haridri and|composed of Haridra and
209:1|taken wife thrice|taken wite thrice
209:1|Yavaksltara,|Yavakshara,
210:1|O THOU dissipator|O Thou dissipator
210:1|thousand ' years|thousand years
210:1|thunder-like kardness|thunder-like hardness
210:1|suffering-from|suffering from
210:1|luxurious-growth|luxurious growth
210:1|greyness. of|greyness of
210:1|years inthe possession|years in the possession
211:1|Apam&rga|Apamarga
211:1|through tht passage|through the passage
211:1|Gandhapash&nam|Gandhapashanam
# page n673: "influnces" as printed
211:1|off the influence of malignant stars|off the influnces of malignant stars
212:1|a mail may|a man may
212:1|get Mrid of|get rid of
212:1|ensigned deity,' by|ensigned deity, by
212:2|Vrishcliika|Vrishchika
# page n674: "efficacacious" as printed
212:2|they prove efficacious in|they prove efficacacious in
212:2|with Yasyam water|with Vasyam water
212:2|relieved of nil effects|relieved of all effects
212:2|in Cli'orosis|in Chlorosis
212:2|roots Uik' n with|roots taken with
212:2|three da s in|three days in
212:2|combination 'pasted)|combination (pasted)
212:2|off the" influences|off the influences
212:2|white Gunji plants|white Gunja plants
213:1|Hari said '—Pasted|Hari said:—Pasted
213:1|and Nagavall pasted|and Nagavala pasted
213:1|white Punarniva taken|white Punarnava taken
213:1|forms t)f cutaneous|forms of cutaneous
213:1|Durva. grass|Durva grass
213:1|Pama and dyspncea.|Pama and dyspnoea.
213:1|Rubbino-of the body|Rubbing of the body
213:1|Durva, rakajangha,|Durva, Kakajangha,
213:1|pasted Kakajanghi acts|pasted Kakajangha acts
213:1|Jaundice, Chlorosis, Hasmoptisis,|Jaundice, Chlorosis, Haemoptisis,
214:1|one, whotakes|one, who takes
214:1|pasted Lajjaluki,|pasted Lajjaluka,
214:1|with Kinjikam|with Kanjikam
214:1|Manah-shila' Karanjam|Manah-shila Karanjam
214:1|with the Vapours|with the vapours
214:1|Nageshvaram, ' Maricham|Nageshvaram, Maricham
# page n679: "efiects", "remidial" as printed
214:1|due to the effect of a poison|due to the efiects of a poison
214:1|Daru- Haridra|Daru-Haridra
214:1|prove remedial to spider-poisons Plasters|prove remidial to spider-poisons. Plasters
214:1|(▼venom).|(venom).
215:1|Bhumi Kushinda|Bhumi Kushanda
215:1|relieve tlie breast|relieve the breast
215:1|Kiravella roots|Karavella roots
# page n680: "solultion", "Papa-rogam" as printed
215:1|a solution of Tila|a solultion of Tila
215:1|relieve Pipa-rogam.|relieve Papa-rogam.
215:1|quantity of Laksha' through|quantity of Laksha through
215:1|cures leucorrhcea.|cures leucorrhoea.
215:1|powders'" of|powders of
215:1|and Trilcantakam|and Trikantakam
215:1|Shankinabhi, Vachi,|Shankanabhi, Vacha,
# page n681: "conbination" as printed
215:1|milk, in conjunction with honey|milk, in conbination with honey
215:1|huskless Masha'pulse and|huskless Masha pulse and
215:1|seeds, in conjunction with|seeds, in conbination with
192:1|indigestible|indigestable
192:1|as 'well|as well
192:1|Doshas, Dhitus|Doshas, Dhatus
192:1|equilibrium|equlibrium
192:1|Dhitus;|Dhatus;
192:1|Viyu,|Vayu,
192:1|The Viyu|The Vayu
192:1|or ' astringent|or astringent
192:2|patient,,|patient,
192:2|tempt-rament|temperament
192:3|Sadhirana|Sadharana
192:3|person,' youth|person, youth
192:3|calculated. to|calculated to
192:4|c.ure|cure
192:4|of tbe oil or Gbrita,|of the oil or Ghrita,
192:5|phlt-gmagougic,|phlegmagougic,
192:5|Mudga "pulse|Mudga pulse
192:5|Mas-ha|Masha
192:5|Rajamcisha is n on -aphrodisiac|Rajamasha is non-aphrodisiac
192:5|D shas.|Doshas.
192:5|Rapham. Rushthaka|Kapham. Kushthaka
192:5|generates the Viyu,|generates the Vayu,
192:5|the Rapham|the Kapham
192:5|RapU kachchha|Kapikachchha
192:5|Siddhirtha,|Siddhartha,
192:5|Tarkdri,|Tarkari,
192:5|Mar kara|Markara
192:5|and Vayu and Rapham|and Vayu and Kapham
192:5|Rakamachi|Kakamachi
192:5|Chlngeri|Changeri
192:5|Rapham,|Kapham,
192:5|Raushambha,|Kaushambha,
192:5|Rajika engenders the Viyu|Rajika engenders the Vayu
192:5|Raphah|Kaphah
192:5|Rakshara|Kakshara
192:5|anti toxic,|anti-toxic,
192:5|destroys Vayu and Rapham.|destroys Vayu and Kapham.
192:5|Rarabillam,|Karabillam,
192:5|Doshas is delicious,|Doshas, is delicious,
192:5|Kushntindam|Kushmandam
192:5|urinary j complaints,|urinary complaints,
192:5|Alivuni|Alavuni
192:5|Viyu-generating,|Vayu-generating,
192:5|Ervariika|Ervaruka
192:5|Vivu|Vayu
192:5|Vriksbimla|Vrikshamla
192:5|and Viyu,|and Vayu,
192:5|destroys the Kapham and Viyu.|destroys the Kapham and Vayu.
192:5|Viyu-destroying; Nigarangaphalam|Vayu-destroying; Nagarangaphalam
192:5|Mdtulunga|Matulunga
192:5|destroys the Viyu|destroys the Vayu
192:5|and Viyu-destroying.|and Vayu-destroying.
192:5|Tintidipbalam|Tintidiphalam
192:5|and subdues the deranged Viyu|and subdues the deranged Vayu
192:5|Vakulam, is Viyu|Vakulam, is Vayu
192:5|of the deranged Viyu|of the deranged Vayu
192:5|Kaphah, Kapittham|Kaphah. Kapittham
192:5|mango subdues the deranged Viyu,|mango subdues the deranged Vayu,
192:5|spermatopoetie, amboline|spermatopoetic. Jamboline
192:5|digested, engenders the Viyu|digested, engenders the Vayu
192:5|Kaphah and Viyu|Kaphah and Vayu
192:5|Pittam', Vilvanr engenders the Viyu,|Pittam, Vilvam engenders the Vayu,
192:5|Viyu, Tilam, Rijidanam,|Vayu, Talam, Rajadanam,
192:5|Narikelanr|Narikelam
192:5|and spermatopoetie. Draksha,|and spermatopoetic. Draksha,
192:5|Viyu',|Vayu,
192:5|Ardirakam|Ardrakam
192:5|Saiudhavam|Saindhavam
192:5|Vayusubding.|Vayu-subding.
192:5|impure Nitrate|(impure Nitrate
192:5|parchifving|parchifying
192:5|V&yu-subding;|Vayu-subding;
192:5|subdues the Viyu|subdues the Vayu
192:5|Kapham-Water,|Kapham. Water,
192:5|rejuvenating, and Viyu|rejuvenating, and Vayu
192:5|iGhritam)|(Ghritam)
192:5|beneficial in. Jaundice,|beneficial in Jaundice,
192:5|eedema,.|oedema,
192:5|is. anti-corpulent, verravifuginous,|is anti-corpulent, vermifuginous,
192:5|digestion.,|digestion,
192:5|complairtts,|complaints,
192:5|an'I|and
192:5|tUc|the
192:5|eic.|etc.
192:5|the Viyu.|the Vayu.
192:5|Kaphah-generating and Viyu|Kaphah-generating and Vayu
192:5|hymnptisis,|hymoptisis,
192:5|conquers the Kapham and Viyu.|conquers the Kapham and Vayu.
192:5|Peyi (Gruel)|Peya (Gruel)
192:5|restores the deranged Viyu|restores the deranged Vayu
192:5|normal!|normal
192:5|Peyis made|Peyas made
192:5|is Viyu-destroying.|is Vayu-destroying.
192:5|jusha of barley,|Jusha of barley,
192:5|juice made with Amalaka|Juice made with Amalaka
192:5|parchifyiug and Viyu|parchifying and Vayu
192:5|(Anupinas)|(Anupanas)
192:5|Anupinas,|Anupanas,
193:1|Dhanvantaki|Dhanvantari
193:1|Pitt am|Pittam
193:2|JDevadaru, DhanyaUam,|Devadaru, Dhanyakam,
193:2|coJie.|colic.
193:2|Sindhuttlta,|Sindhuttha,
193:2|Triphald,|Triphala,
193:2|wiili|with
193:2|sugar and honey,|ssugar and honey,
193:2|Aparmirga flowers-tied|Aparmarga flowers tied
193:2|(Tritiyakum.)|(Tritiyakam.)
193:2|him,"proves|him," proves
193:2|Guducbi, Triphali,|Guduchi, Triphala,
193:2|Mridvikd|Mridvika
193:2|Dliatri,|Dhatri,
193:2|reme-' dial to varatisara( fever|remedial to Jvaratisara (fever
193:2|cooled dowrt,|cooled down,
193:2|taken with Kank proves|taken with Kana proves
193:2|Kanft|Kana
193:2|griping paii; -|griping pain.
193:2|(lienteric diarrho) Grahini|(lienteric diarrhoea) Grahini
193:2|Cliitrakam|Chitrakam
193:2|ceiema,|oedema,
193:2|enlargem-nt,|enlargement,
193:2|Audbliidam,|Audbhidam,
193:2|Simudram|Samudram
193:2|A decoc tion|A decoction
193:2|Tilcti,|Tikta,
193:2|Sliyama, Pippali, ugar and honey|Shyama, Pippali, sugar and honey
193:2|Pathya taken with sugar and honey|Pathya taken with ssugar and honey
193:2|Vasa taken with sugar and honey|Vasa taken with ssugar and honey
193:2|virtue- A|virtue. A
193:2|bj taking|by taking
193:2|A 'confection|A confection
193:2|Ghritam'cooked|Ghritam cooked
193:2|expressed:! juice|expressed juice
193:2|Vidanga, Triphali and Vishva|Vidanga, Triphala and Vishva
193:2|vomiting, Triphali taken|vomiting. Triphala taken
193:2|Kushminda|Kushmanda
193:2|the, same|the same
193:2|Vataraktamfj|Vataraktam;
193:3|Rdsna|Rasna
193:3|asafcetida,|asafoetida,
193:3|infusion of Triphali,|infusion of Triphala,
193:3|Parinima|Parinama
193:3|Triphali-powder,|Triphala-powder,
193:3|Yavakshira,|Yavakshara,
193:3|A'nlha.|A'naha.
193:3|Triphali, Dhinya,|Triphala, Dhanya,
193:3|Sliivci-Ghritam|Shiva-Ghritam
193:3|PSshdnabheda, Eli|Pashanabheda, Ela
193:3|strangurv,|strangury,
193:3|concretion s|concretions
193:3|D&rvi,|Darvi,
193:3|Ascitespatient.|Ascites-patient.
193:3|Punarnavi|Punarnava
193:3|Krishni|Krishna
193:3|Gambhirika'|Gambhirika
193:3|Pal&sha|Palasha
193:3|Varshdbhu,|Varshabhu,
193:3|Shobh&njana|Shobhanjana
193:3|/abcesses).|(abcesses).
193:3|decoction of Triphali,|decoction of Triphala,
193:3|Shvadanstrd,|Shvadanstra,
193:3|and ewe ulcers.|and cure ulcers.
193:3|with th expressed pice of Durvi|with the expressed juice of Durva
194:1|knife! after|knife, after
194:1|M&nsa|Mansa
194:1|maligT nant|malignant
194:1|Guoulu,|Guggulu,
194:1|of Triphali,|of Triphala,
194:1|down Triphala"|down Triphala
194:1|charred Triphala"|charred Triphala
194:1|Triphalci,|Triphala,
194:1|In a! case|In a case
194:1|mixtd|mixed
194:1|emetics aud|emetics and
194:1|black -pepper|black-pepper
194:1|treacle-Plasters|treacle. Plasters
194:1|Haridr&,|Haridra,
194:1|eow's|cow's
194:1|Tilam, Triphali,|Tilam, Triphala,
194:1|Vidanga, Triphali,|Vidanga, Triphala,
194:1|Dhitri,|Dhatri,
194:1|This medicine is, also|This medicine is also
194:1|decoction of Dhitri|decoction of Dhatri
194:1|Visa, Guduchi, Triphali,|Vasa, Guduchi, Triphala,
194:1|Durvi|Durva
194:1|Pami,|Pama,
194:1|Va'sa',|Vasa,
194:1|Markara, Triphali,|Markara, Triphala,
194:1|Pathya-,|Pathya,
194:1|and 'treacle|and treacle
194:1|and and Dhanyakam.|and Dhanyakam.
194:1|Kinjika|Kanjika
194:1|Cook 3 Kudava|Cook a Kudava
194:1|Triphali-decoction,|Triphala-decoction,
194:1|Pathi, Vyosha, and Rasinjanam|Patha, Vyosha, and Rasanjanam
194:1|J&tipatram,|Jatipatram,
194:1|inflammation, Sand|inflammation, and
194:1|D&rvi, and Rasinjanam|Darvi, and Rasanjanam
194:1|Daru-Haridri, Rasftnjanam,|Daru-Haridra, Rasanjanam,
194:1|or of Triphali|or of Triphala
194:1|aluke-warm|a luke-warm
194:1|Drakshi,|Draksha,
194:1|Viyu|Vayu
194:1|typeof|type of
194:1|SUryavartam,|Suryavartam,
194:1|of.Saiivairchala|of Sauvarchala
194:1|with honey: In|with honey. In
194:1|leucorrhce thejexpressed juice of Vaka,|leucorrhoea the expressed juice of Vasaka,
194:1|woman should' take|woman should take
194:1|washings of rice. ' A|washings of rice. A
# page n619: new indented paragraph "Now hear me discourse on the therapeutics of Grahani"
193:2|SPLIT|Now hear me discourse on the therapeutics
193:2|Parpat&ka,|Parpataka,
193:2|Piy&la,|Piyala,
179:1|Sannip&tika|Sannipatika
179:1|are ' called|are called
183:5|Mans&rvuda|Mansarvuda
206:1|as its'(oil's) actual|as its (oil's) actual
214:1|similarly' taken|similarly taken
# reader F: chapters 216-248
# 216 (page n682)
216:1|bones '.tied|bones tied
216:1|would Relieve itches|would relieve itches
# 217 (pages n682-n686)
# page: a = long a
217:1|Plribhadrakam,|Paribhadrakam,
217:1|Kant'ikari,|Kantikari,
217:1|Ativali,|Ativala,
217:1|Shvadanshtri,|Shvadanshtra,
217:1|Vachi, Aguru,|Vacha, Aguru,
217:1|Saindhavar,|Saindhavam,
217:1|(PArshva|(Parshva
217:1|relieving; otalgia|relieving otalgia
217:1|Mul'akam|Mulakam
217:1|Sbuktam|Shuktam
# page n683: germination
217:1|determination of|germination of
217:1|medicinal I oil|medicinal oil
217:1|admixture ©f|admixture of
217:1|iMulakam|Mulakam
217:1|Kush tham, Dam, Sliigru, Rsanjanam, Sauvarclialam, Yavakshara|Kushtham, Daru, Shigru, Rasanjanam, Sauvarchalam, Yavakshara
217:1|Mdtulunga|Matulunga
# page n684: Ksharatailas
217:1|Kshiratailas|Ksharatailas
217:1|Jirakam, Sauvarclialam,|Jirakam, Sauvarchalam,
217:1|medicinal.Ghritam|medicinal Ghritam
217:1|Sharivd,|Shariva,
217:1|Jiti,|Jati,
217:1|Apmarga,|Apamarga,
217:1|ShataVari, Vachd,|Shatavari, Vacha,
217:1|first hearing-|first hearing.
217:1|(carbuncles)..|(carbuncles).
217:1|Nimva, Triphali,|Nimva, Triphala,
217:1|administered, of employed|administered, or employed
217:1|unguent, if removes|unguent, it removes
217:1|Prasthasof|Prasthas of
217:1|oil Cook it|oil. Cook it
217:1|in Gases of|in cases of
217:1|leucorrhcea|leucorrhoea
217:1|Jamvu,.|Jamvu,
217:1|their, speedy, healing|their speedy healing
# ornament
217:2|*|
# 218 (pages n686-n688)
218:1|Rajani,. Patha|Rajani, Patha
218:1|Trikatu. and common|Trikatu and common
218:1|Siddha-rthakam,|Siddharthakam,
218:1|Hingu,.|Hingu,
218:1|Ptiyangu,|Priyangu,
218:1|Trikatu. pounded|Trikatu pounded
218:1|Kushth&m,|Kushtham,
218:1|Baridra,|Haridra,
218:1|with This paste|with this paste
# page n686: no comma between iron and rust
218:1|Katu., iron, rust,|Katu, iron rust,
218:1|Shringi,.Punarnava,|Shringi, Punarnava,
218:1|Patba,|Patha,
218:1|Triphali, Vadaram|Triphala, Vadaram
# page n687: buffalos
218:1|cow buffalo, cows|cow buffalos, cows
# 219 (pages n688-n691)
219:1|said r—O|said:—O
219:1|prophylatic formula known as Vaisbnavam|prophylatic formula known as Vaishnavam
219:1|guard my aides,|guard my sides.
219:1|author I the|author of the
219:1|May ReLma|May Rama
219:1|Rama, th& delight|Rama, the delight
# page n690
219:2|discus of Visudeva|discus of Vasudeva
219:2|halo lit. spokes)|halo (lit. spokes)
219:2|those,that|those that
219:2|in momenta of|in moments of
# 220 (pages n691-n692)
220:1|I' bow down|I bow down
220:1|pole ns|polens
220:1|a 1 Vidyadhara.|a Vidyadhara.
# 221 (pages n692-n693)
221:1|with -the Shesha|with the Shesha
221:1|May ihe boar|May the boar
221:1|the to r-toise|the tortoise
221:1|Nariyana, in|Narayana, in
221:1|Mddhava,|Madhava,
# 222 (pages n693-n698)
222:1|coloured, quadrangle|coloured quadrangle
222:1|Java and Vijyaya|Jaya and Vijyaya
222:1|starting, with|starting with
222:1|mouth;,|mouth;
222:1|on the, crown|on the crown
222:1|phalangesof. fingers.|phalanges of fingers.
# page n694: "Om"
222:1|"Otti"|"Om"
222:2|coupled with" Om" and" Namas"|coupled with "Om" and "Namas"
222:3|vowel letters,'|vowel letters,
222:3|Sh&riran&ysa|Shariranaysa
222:3|is being; saturated.|is being saturated.
# page n695: "effulgence of clear"
222:3|the effulgence clear,|the effulgence of clear,
222:4|'"La"|"La"
222:4|in it's eastern|in its eastern
222:4|Mahibhutas|Mahabhutas
222:4|outside! the|outside the
222:5|Nitya.|Nitya
222:5|worship.,|worship.
222:5|Likewise,-|Likewise,
222:5|exposed in, a|exposed in a
222:5|neck. and|neck, and
222:5|the last' in|the last in
222:5|classjof|class of
# 223 (pages n698-n700)
223:1|Nityaklinnd|Nityaklinna
223:1|Amv Hrim,|Am, Hrim,
223:1|Narayatia.|Narayana.
223:1|Maha-pretasani,|Maha-pretasana,
223:1|Kraim, Nairn,|Kraim, Naim,
223:1|Asilinga,|Asitanga,
223:2|worshipped Jn south-east|worshipped in south-east
223:2|and Vilini in|and Vilina in
223:2|north-east - chamber|north-east chamber
223:3|as Jv&lamukhi-Krama.|as Jvalamukhi-Krama.
223:3|goddess Jvalimukhi|goddess Jvalamukhi
223:3|JMahendrani,|Mahendrani,
223:3|Majiendri,|Mahendri,
223:3|By Worshipping|By worshipping
# 224 (pages n700-n703)
224:1|obeisance to Garia,|obeisance to Gana,
224:1|the soothsayer should|the sooth-sayer should
224:1|banner, carnal,|banner, camel,
224:2|thinking "about|thinking about
224:3|presages foss of|presages loss of
224:3|chamber of the do? foretells|chamber of the dog foretells
224:4|bull 'predicts|bull predicts
224:4|of the, lion predicts|of the lion predicts
224:5|Bull seen! in|Bull seen in
224:7|Bannerjseen|Banner seen
224:7|defeat. a Elephant|defeat. Elephant
# 225 (pages n703-n704)
225:1|water. -Shakra,|water. Shakra,
225:1|contrary-direction.|contrary direction.
225:1|at the clos of|at the close of
# 226 (pages n704-n709)
226:1|smaller-number|smaller number
226:1|or, possessed|or possessed
226:1|coloured like, patches|coloured like patches
226:1|those-which|those which
# page n705: mouse-coloured, hyphen at line end
226:1|mnusecoloured|mousecoloured
226:2|afflicted;with,|afflicted with,
226:2|a Va'taja origin|a Vataja origin
226:2|Chitra-kam,|Chitrakam,
226:2|Kanjikam fa kind|Kanjikam (a kind
226:2|Arlca,|Arka,
226:2|Cbitrakatn,|Chitrakam,
226:2|through-the medium|through the medium
226:2|to a 'horse|to a horse
226:2|by a Palarfl weight|by a Palam weight
226:2|decoction ol Triphala|decoction of Triphala
226:2|meat soup misted|meat soup mixed
226:2|should be. given|should be given
226:2|In all; diseases|In all diseases
226:2|five Palam is' reached.|five Palam is reached.
226:2|-Sixty Palam is; the|Sixty Palam is the
226:2|ulcers,- cutaneous|ulcers, cutaneous
226:2|(dropsical swelling)"|(dropsical swelling)
226:2|Go'kshura|Gokshura
226:2|colour. Th visitation|colour. The visitation
226:2|circumstances.;|circumstances.
226:3|con nection|connection
226:3|of water Food|of water. Food
226:3|Dashamulam/|Dashamulam,
226:3|Thu I have|Thus I have
# 227 (pages n709-n717); broken closing parentheses in the print's Latin names read as quotes or letters
227:1|science of Ayurveda to|science of A'yurveda to
227:1|Momardica Charanteal.|Momardica Charantea).
227:1|Nlgavala Ts called|Nagavala is called
227:1|called Grokshura|called Gokshura
227:1|terestris Shitavari,|terestris). Shatavari,
227:1|and lndivari|and Indivari
227:1|Krishna.,|Krishna,
227:1|Kshudri,|Kshudra,
227:1|Mash&parni|Mashaparni
227:1|Ashvattba|Ashvattha
227:1|Parkati - Gardhavanda,|Parkati Gardhavanda,
227:1|(Tliaspesia; Pahulnea). Pirtha,|(Thaspesia Pahulnea). Partha,
227:1|Bhalldtaka|Bhallataka
227:1|Tra yama.na|Trayamana
227:1|Faliolosurri),|Faliolosum),
227:1|Vahuvahd.|Vahuvaha.
227:1|Shveta arid|Shveta and
227:1|(Sweet" Flag).|(Sweet Flag).
227:1|the names. of|the names of
227:1|(Mariscus Cyprus).|(Mariscus cyprus).
227:1|Brahmana-Yaslitika|Brahmana-Yashtika
227:1|(curriin seeds'),|(cumin seeds),
227:1|or Indica).,|or Indica).
227:1|Tikta'are|Tikta are
227:1|Katu-rohinj|Katu-rohini
227:1|issynony. mous|is synonymous
227:1|Prichina,|Prachina,
227:1|Toshanasha' and°Rambha|Toshanasha and Rambha
227:1|Pufam,|Puram,
227:1|Shravi-and Gajabhaksbya|Shrava and Gajabhakshya
227:2|their sjions removed.|their stones removed.
227:2|Samangl and Kunjarl|Samanga and Kunjara
227:2|Sitam„|Sitam,
227:2|Gosbirsham,|Goshirsham,
227:2|Yiri,|Vira,
227:2|Karkatd-Shringi|Karkata-Shringi
227:2|Tugikshiri,|Tugakshiri,
227:2|of the Bamboo and Grapes|of the Bamboo), and Grapes
227:2|Drakshi,|Draksha,
227:2|(Vitis Vinifera.|(Vitis Vinifera).
227:2|Ushir&m and Mrinilam|Ushiram and Mrinalam
227:2|Gop'avalli|Gopavalli
227:2|Putakd,|Putaka,
227:2|signifying ' Night,"are the synonyms of Haridrd|signifying "Night," are the synonymes of Haridra
227:2|Amritd,|Amrita,
227:2|Suryabhaktd|Suryabhakta
227:2|Pishana-bheda|Pashana-bheda
227:2|and -Chchhatra|and Chchhatra
227:2|Sh&Ia|Shala
227:2|Upa.stha,|Upastha,
227:2|Saugandha. parnika|Saugandha-parnika
227:2|trifoliuni.|trifolium).
227:2|synonymesof|synonymes of
227:2|(Nymphsea|(Nymphaea
227:2|Slioria Robusta while|Shoria Robusta), while
227:2|Vahuvira|Vahuvara
227:2|Slileshmataka iCordia|Shleshmataka (Cordia
227:2|Sepistun,'.|Sepistun).
227:2|Mrigechchhd|Mrigechchha
227:2|Sunandalja,|Sunandaka,
227:2|Chhatrd|Chhatra
227:2|K&ka-jangha (Leea hirta while|Kaka-jangha (Leea hirta), while
227:2|Polyandrum.|Polyandrum).
227:2|Sankliini, Sukiimari,|Sankhini, Sukumari,
227:2|Gavkkshi,|Gavakshi,
227:2|Colocynthus while|Colocynthus), while
227:2|phillipinesis.|phillipinesis).
227:2|(Gamboge" thistle,|(Gamboge thistle,
227:2|of Nagaval (Sida Spinosa while|of Nagavala (Sida Spinosa), while
227:2|Maiabaricum)|Malabaricum)
227:2|Tirksha-Shailam,|Tarksha-Shailam,
227:2|name of Kharft,|name of Khara,
227:2|a synonym of Apamarga|a synonyme of Apamarga
227:2|Simhdsya,|Simhasya,
227:2|Kat-phalanv (Myrica SapidaK|Kat-phalam (Myrica Sapida).
227:2|Pushkarara and|Pushkaram and
227:2|Puslikaramulam|Pushkaramulam
227:2|Calendulacea.|Calendulacea).
227:2|Tikt&lavu|Tiktalavu
227:2|Vulgaris-)|Vulgaris.)
227:2|is-another|is another
227:2|Ashvamiraka|Ashvamaraka
227:2|EIvaluk Sindhu,|Elvaluk). Sindhu,
227:2|potashlit.|potash (lit.
227:2|Sarjiki|Sarjika
227:2|Natrabhesajam|Netrabhesajam
227:2|eye-cure) ae|eye-cure) are
227:2|Kishisha and|Kashisha and
227:2|Naipili,|Naipali,
227:2|arsanict,|arsanic),
227:2|(sulpharj|(sulphar)
227:2|Mercury-lit:—|Mercury—lit:—
227:2|Skulvam, and MIechcha-mukham|Shulvam, and Mlechcha-mukham
227:2|Tamram 'copper),|Tamram (copper),
227:2|Adrisararri|Adrisaram
227:2|essence o" rock)|essence of rock)
227:2|(and steel'.|(and steel).
227:2|(honey.|(honey).
227:2|Ska, Sitopala,|Sita, Sitopala,
227:2|Trisugandhf.|Trisugandhi.
227:2|Chaiurjatam.|Chaturjatam.
227:2|Pippaliirmlam,|Pippalimulam,
227:2|Panchakolam Bhutrilanga,|Panchakolam. Bhutrilanga,
227:2|species Shalikl,|species Shalika.
227:2|Panicum stalicum and|Panicum stalicum), and
227:2|and Puti are|and Puta are
227:2|Sativiuin).|Sativium).
227:2|Mishakas|Mashakas
227:2|make ona Prasriti.|make one Prasriti.
227:2|Kansapatrab|Kansapatrah
227:2|Bbara.|Bhara.
227:2|double. - Valam|double. Valam
227:2|SPLIT|Valam is another
227:2|Turaslikakam,|Turashkakam,
227:2|'Deodara).|Deodara).
227:2|Granthi is Another|Granthi is another
227:2|Mdnshi.|Manshi.
227:2|Purain,|Puram,
227:2|(Olibanum), And|(Olibanum), and
227:2|and Vena are the synonyms of Saireyakahj|and Vana are the synonymes of Saireyakah
227:2|Shobanjana Jvala. and|Shobanjana, Jvala and
227:2|Jayi, Jayanti|Jaya, Jayanti
227:2|Moratha" te another|Moratha is another
227:2|Sampdka|Sampaka
227:2|Cassia Fistula,|Cassia Fistula),
227:2|VayastM,|Vayastha,
227:2|Chchhinmi,|Chchhinna,
227:2|Kirdta-tikta,|Kirata-tikta,
227:2|Kindatiktaka|Kandatiktaka
# 228 (pages n717-n723)
228:1|O Kdty&yana,|O Katyayana,
228:1|singular -dual|singular dual
228:1|added t? the|added to the
228:1|in Prdtipadikam,|in Pratipadikam,
228:1|verb (Lingartha.|verb (Lingartha).
228:1|'Am,""Au,"and "Shas"|"Am," "Au," and "Shas"
228:1|terms ' Antara" and" Antanana."" Ta"" Bhyam,"and" Bhis"|terms "Antara" and "Antarena." "Ta," "Bhyam," and "Bhis"
228:1|of the Tritiya' (accusative|of the Tritiya (accusative
228:1|case). Tritiya' inflexions|case). Tritiya inflexions
228:1|Karanam lit. instrument),|Karanam (lit. instrument),
228:1|called its Karti (doer). "Em,"" Bhyam,"and" Bhyas"|called its Karta (doer). "Em," "Bhyam," and "Bhyas"
228:1|delectable.,"Nangsi,"" Bhyam" and" Bhyas"|delectable. "Nangsi," "Bhyam" and "Bhyas"
228:1|"Nas,"" Us,"and" Am"|"Nas," "Us," and "Am"
228:1|"Unga,"" Usa,"and" Sup"|"Unga," "Usa," and "Sup"
228:1|Adhikaranam locative case). Adhikarariam|Adhikaranam (locative case). Adhikaranam
228:1|with" Ena,"as|with "Ena," as
228:1|Saha(with),|Saha (with),
228:1|prefixes" Anu,"" Pari,"" Prati"|prefixes "Anu," "Pari," "Prati"
228:1|verb" Mana,"implying|verb "Mana," implying
228:1|objective" inflexion.|objective inflexion.
228:1|Svaha" Vashat"|Svaha "Vashat"
228:1|like" for that reason,"or" for that purpose" they|like "for that reason," or "for that purpose" they
228:1|(denoting accompaniment,|(denoting accompaniment),
228:1|ox contingency of an, event|or contingency of an event
228:1|with;"S.vami,"Adhipali"" Ishvara"|with "Svami," Adhipali" "Ishvara"
228:1|locative oh possessive|locative or possessive
228:1|with" Hetu"|with "Hetu"
228:1|substantives used, in|substantives used in
228:2|of Prdtipadikam,|of Pratipadikam,
228:2|and Dhalu (root). A Dhdtu|and Dhatu (root). A Dhatu
228:2|declined i.o ten|declined in ten
228:2|Lakiras. "Tip, Tas"' "Anti"|Lakaras. "Tip, Tas" "Anti"
228:2|(Lat).. Sip, Thas,. Tha|(Lat). Sip, Thas, Tha
228:2|"Mi"" Vas"|"Mi" "Vas"
228:2|Dhve"; and|Dhve; and
228:2|with, "Sma.n Lang|with "Sma." Lang
228:2|bene diction|benediction
228:2|tense L.ring|tense Lring
228:2|(Lit) ia used|(Lit) is used
228:2|vice, versd.|vice versa.
228:3|'Now I shall|Now I shall
228:3|make Vipragram, "Sa"|make Vipragram. "Sa"
228:3|with" Idam, "makes Veeda'm, "Su" and" Uttamam" Su,ttaroam,|with "Idam," makes Veeda'm, "Su" and "Uttamam" Suttamam.
228:3|1's.ha, make Langa-i leesha., Mana and l'sha)$ make" Manishaya"" Ganga." and" Udakam" make" Gangodakam."|I'sha make Langaleesha, Mana and I'shaya make "Manishaya" "Ganga" and "Udakam" make "Gangodakam."
228:3|Ishyara ma Ta|Ishvara ma Ta
228:3|Tat.Shmashinakam.|Tat.Shmashanakam.
228:3|Bhavara-Hikhati.|Bhavamllikhati.
228:3|Tan and Shate|Tan and Shete
228:3|Sat and Arojianam|Sat and Archanam
228:4|Jnina-dasksha,|Jnana-dasksha,
228:4|Vrdhma,|Vrahma,
228:5|Pita iPitri),|Pita (Pitri),
228:5|Mrigabedb,|Mrigabedh,
228:5|K&shthatat|Kashthatat
228:5|Vlri (wateri,|Vari (water),
228:5|(wbrnan,|(woman),
228:5|a re married widow Dhenu|a remarried widow), Dhenu
228:5|Mata. (mother)|Mata (mother)
228:5|(rainy reason Ushnik|(rainy reason), Ushnik
228:6|Karta. (master|Karta (master
228:6|Madhutakshd and Dirgha-p&t|Madhutaksha and Dirgha-pat
# 229 (pages n723-n738)
229:1|their per formers.|their performers.
229:1|Vedic Jriteaj|Vedic rites,
229:1|and -the acts|and the acts
229:1|noble, parentage,|noble parentage,
229:1|near &he preceptor|near the preceptor
229:1|of AgniHotra|of Agnihotra
229:1|re sidence|residence
229:1|(Vanaprastha hermit.|(Vanaprastha hermit).
229:1|sundry lit. not|sundry (lit. not
229:1|social order?.|social orders.
229:2|from the. time|from the time
229:2|own wood both|own good both
229:2|shall Bathe|shall bathe
229:2|of thejday|of the day
229:2|One Mrittika' (half|One Mrittika (half
229:2|Half Mrittiika" in|Half Mrittiika in
229:3|seven, 10 each|seven, to each
229:3|orifices q( the|orifices of the
# page n726 prints "measurs"
229:3|purifying measure,|purifying measurs,
229:3|viz., -external|viz., external
229:4|A Brahman a shall|A Brahmana shall
229:4|Yaj,us|Yajus
229:4|lips lie shall|lips he shall
229:4|shall '.touch|shall touch
229:4|umbilicus;.|umbilicus;
229:4|by oe touching|by one touching
229:4|and Ihdra|and Indra
229:4|alone-by|alone by
229:4|that oa© might|that one might
229:5|cleanse His person|cleanse his person
229:5|Apamagar Shirisha,|Apamarga, Shirisha,
229:5|as-tooth-brushes.|as tooth-brushes.
229:5|the teeth',|the teeth,
229:5|day an flight,|day and night,
229:5|in the Ganges/'|in the Ganges."
229:5|shall'recite|shall recite
229:5|Dash a- Pap a- H a ra.|Dasha-Papa-Hara.
229:5|day, vis.,|day, viz.,
229:5|the perform-ante of his Sandhya. rite,|the performance of his Sandhya rite,
229:5|the Horn? is|the Homa is
229:5|(Garhapntyagnii|(Garhapatyagni)
229:5|god, Kumdra.|god, Kumara.
229:5|Vyaliritis,|Vyahritis,
229:5|Tripida|Tripada
229:6|el tne Vedta|of the Vedic
229:6|trail scribed|transcribed
229:6|be demoted|be devoted
229:6|(Poshya-varga.|(Poshya-varga).
229:6|elevated, mountains.|elevated mountains.
229:6|connected with, the|connected with the
229:6|(Arthas!.|(Arthas).
229:7|There are. three|There are three
229:7|(possessions;|(possessions)
229:7|Kshatriya. Sre money|Kshatriya are money
229:7|courts, arid that|courts, and that
229:7|agriculture arid trade.|agriculture and trade.
229:7|agriculture trade, or|agriculture, trade, or
229:7|irripedi-ments|impediments
229:7|in Usury|in usury
229:7|Brahmarias|Brahmanas
229:7|are I the|are the
229:7|acquire Wealth|acquire wealth
229:7|Shudt-a|Shudra
229:7|futl-bodied|full-bodied
229:7|(vegetables',|(vegetables),
229:7|artic les|articles
229:7|expiation,.|expiation.
229:8|Kamyain|Kamyam
229:8|Nairn ittika|Naimittika
229:10|TV bath|A bath
229:10|Prijapatyam|Prajapatyam
229:10|Ma"gha|Magha
229:10|(February,. March)|(February, March)
229:10|moon's, wane|moon's wane
229:10|a. man|a man
229:10|satisfied, with|satisfied with
229:10|his-hair|his hair
229:11|one shall) propitiate|one shall propitiate
229:11|water, lie shall|water, he shall
229:11|libations, of|libations of
229:11|water in. his|water in his
229:12|as well: as|as well as
229:12|to. the highest|to the highest
229:12|of water"'|of water"
229:12|Tarpanara.|Tarpanam.
229:12|grand refuse,|grand refuge,
229:12|The gad Vishnu|The god Vishnu
229:12|runs as,.|runs as,
229:12|systems,"or|systems," or
229:12|that, "offerings|that, offerings
229:12|should he waived|should be waived
229:13|and. the feeding|and the feeding
229:13|it beans fruit|it bears fruit
229:14|be take) after|be taken after
229:14|a Brahrnana|a Brahmana
229:14|unto-ambrosia;|unto ambrosia;
229:14|The Gftrhapatya|The Garhapatya
229:14|a roai;|a man;
229:14|'fire and|fire and
# 230 (pages n738-n741)
230:1|'Now hear me,|Now hear me,
230:1|O Sbankara,|O Shankara,
230:1|Acts er a man|Acts of a man
230:1|acts are bis true|acts are his true
230:1|a man shall-, practise|a man shall, practise
230:1|to a man j or|to a man or
230:1|pride delusion atid|pride delusion and
230:1|egotistic, feelings.|egotistic feelings.
230:1|whatsoever O Hara,|whatsoever. O Hara,
230:1|obtain frence there|obtain; hence there
# page n740: rich
230:1|so the fish are|so the rich are
# 231 (pages n741-n749)
231:1|accumulated On the|accumulated on the
231:1|or a flee,|or a flea,
231:1|Ch&ndrdyanam.|Chandrayanam.
231:1|(Sh id Ratram.)|(Shad Ratram.)
231:1|a Chanddla shall practise|a Chandala shall practise
231:1|with a Chanddla,|with a Chandala,
231:2|a Chanddla, before|a Chandala, before
231:2|the Gdyatri,|the Gayatri,
231:2|a Chanddla or|a Chandala or
231:2|wish. to reenter|wish to reenter
231:2|Krichchha, Vratas and three Chandrdyanash|Krichchha Vratas and three Chandrayanas,
231:2|holy Yashishtha.|holy Vashishtha.
231:2|failed to. completely practise a Prdjupatyqm shall regain, her|failed to completely practise a Prajapatyam shall regain her
231:2|by a S'udra,. similarly|by a S'udra, similarly
231:2|regain bis purity|regain his purity
231:2|five nights! Undefiled|five nights. Undefiled
231:2|stream of water;.|stream of water;
231:2|all pollution constantly|all pollution; constantly
231:2|place it "on the|place it on the
231:2|cleansed jhis|cleansed his
231:2|Tapta Krichehham penance by way of expiation. No|Tapta Krichchham penance by way of expiation. No
231:2|a Shadr&tram|a Shadratram
231:2|dry meat one shall practise a Tapta Krichehham|dry meat one shall practise a Tapta Krichchham
231:2|practise a Tapta Krichehham by|practise a Tapta Krichchham by
231:2|the Gtyatri|the Gayatri
231:2|of a Brdhmana,|of a Brahmana,
231:3|a Brail., mana|a Brahmana
231:3|three nigl ts only.|three nights only.
231:3|death-unclean ness|death-uncleanness
231:3|when Br&hmanas|when Brahmanas
231:3|of.Agni-Hotra|of Agni-Hotra
231:3|vowist arid a|vowist and a
231:4|A woman ih ker menses|A woman in her menses
231:4|or a Chanddla or|or a Chandala or
231:4|while S'udrls|while S'udras
231:4|A Brdhmana, a|A Brahmana, a
231:4|jackal, of monkey|jackal, or monkey
231:4|pitcherfuls" of water should be baled out of its bed,|pitcherfuls of water should be baled out of its bed,
231:4|practising an" expiatory|practising an expiatory
231:4|and majce gifts|and make gifts
231:5|a wjnedrinker,|a wine-drinker,
231:5|in the forest j and|in the forest; and
231:6|for a fort night,|for a fortnight,
231:6|three twice born orders,|three twice-born orders,
231:6|as son as|as soon as
231:6|is double df what|is double of what
231:6|connection, with|connection with
231:6|p'enance,|penance,
231:6|water On the first)|water on the first
231:6|Tapta-Krichchha- Vratam?|Tapta-Krichchha-Vratam.
231:6|Vratam, Which extinguishes all sin-,|Vratam, which extinguishes all sin,
231:7|(Pinda) On the|(Pinda) on the
231:7|go On decreasing|go on decreasing
231:7|till 'the day|till the day
231:7|white ccrw,|white cow,
231:7|proportions vis.,|proportions viz.,
231:7|four Mishas|four Mashas
231:7|By'performing|By performing
# 232 (pages n749-n753)
232:1|and S'udras;.and|and S'udras; and
232:1|peopled by-men|peopled by men
232:1|was an-incarnation|was an incarnation
232:1|yellow-com plexioned|yellow-complexioned
232:1|the-duration|the duration
232:1|of Brdhmana and|of Brahmana and
232:1|intellect/ (comparative|intellect (comparative
232:1|to his. own|to his own
232:1|to Paila;. the Sama Veda, to- Jaimini;.- the|to Paila; the Sama Veda, to Jaimini; the
232:1|to Mahimuni. To Vaishanu payana|to Mahamuni. To Vaishampayana
232:1|Puranas, to- Suta,|Puranas, to Suta,
232:1|god Hari.'.|god Hari.
232:1|the creation, of|the creation of
232:1|(Sarga, dissolution of the universe (PratU sarga.), gen.eotbgies-of|(Sarga), dissolution of the universe (Pratisarga), geneologies of
232:1|the canals of|the annals of
232:1|Maha 'great)|Maha (great)
232:1|Brabmam,|Brahmam,
232:1|Shaivam,. Bhagavatam, Bha-vkhyairn, Naradiyam-, Skandam, Laingam,. Varahalcam,|Shaivam, Bhagavatam, Bhavishyam, Naradiyam, Skandam, Laingam, Varahakam,
232:1|Kaurmam Matsvam,|Kaurmam, Matsyam,
232:1|minor Puranas,.|minor Puranas,
232:1|Sanat-kumiram, Narsinham|Sanat-kumaram, Narsinham
232:1|narrated! by the god Kumira,|narrated by the god Kumara,
232:1|incidents narrated! by the holy Durvsa,|incidents narrated by the holy Durvasa,
232:1|one narrated/ by the hely Nirada,|one narrated by the holy Narada,
232:1|Vamanam., the one Belated:|Vamanam, the one related
232:1|M&heshvaram, the Sharn.ba.rn, the Sarvartba Sanchayam, the. one|Maheshvaram, the Shambam, the Sarvartha Sanchayam, the one
# page n751: Puranam
232:1|Puranas. The Puranas, the Dharma|Puranas. The Puranam, the Dharma
232:1|Nyiya (Logic', Mimansa lExegetic ohilo.- sophy) Ayurveda i Medical Science,|Nyaya (Logic), Mimansa (Exegetic philosophy) Ayurveda (Medical Science),
232:1|(Science. of Wealth,)|(Science of Wealth,)
232:1|Dlianurveda,|Dhanurveda
232:1|D,vaparam,|Dvaparam,
232:1|the w,oil.d by|the world by
232:1|evilrsouledj|evil-souled
232:1|of Kali when, the god Achyu,ta|of Kali when the god Achyuta
232:1|be '.cruel|be cruel
232:2|of nomination or knowledge,|of illumination or knowledge),
232:2|Nescience-)|Nescience)
232:2|found, in men.|found in men.
232:2|abounds in, the|abounds in the
232:2|to he the Satyam|to be the Satyam
232:2|mind, [intellect|mind, intellect
232:2|Q Shaunaka,|O Shaunaka,
232:2|The age in, which|The age in which
232:2|greed,. discontent,|greed, discontent,
232:2|Tamas and. Rajas sufJiep|Tamas and Rajas suffer
232:2|of being?-;—know|of beings—know
232:2|Kali, In the|Kali. In the
232:2|and. abusive of one another Towns|and abusive of one another. Towns
232:2|infested, with|infested with
232:2|viliflers|vilifiers
232:2|Brahrnaiiag will, care|Brahmanas will care
232:2|gratifications, of|gratifications of
232:2|students,- and youths, Vikshus will, contract|students and youths, Vikshus will contract
232:2|with thrir relations, Tapsvins (ascetics) will) live|with their relations, Tapasvins (ascetics) will live
232:2|Diminutive in, size,|Diminutive in size,
232:2|rashly in their conduct, rnen, will walk i the|rashly in their conduct, men will walk in the
232:2|their,- masters,|their masters,
232:2|Tapasas, (ascetics)|Tapasas (ascetics)
232:2|clad in, the|clad in the
232:2|and) filthy as the Bishacha., shall renounce all, ceremonial abluT. tions|and filthy as the Pishacha, shall renounce all ceremonial ablutions
232:2|Atifchis, and cease to. offer|Atithis, and cease to offer
232:2|departed, manes.|departed manes.
232:2|S'udras in, their|S'udras in their
232:2|and, will grudge the behests, of their, lords|and will grudge the behests of their lords
232:2|M;en under the counsel, of the unsanctimonious, heretics will fall off, from|Men under the counsel of the unsanctimonious heretics will fall off from
232:2|of Vishnu, The only|of Vishnu. The only
232:2|feature. in the Brahmanas of Kyiliyuga, is. the|feature in the Brahmanas of Kaliyuga, is the
232:2|will be. able to, shake off. the fetters of r,e-birth,|will be able to shake off the fetters of re-birth,
232:2|singing the. praise|singing the praise
232:2|by medita-. tion, in|by meditation, in
232:2|in the Fyapara,|in the Dvapara,
232:2|acquired w, the Kali. Yuga|acquired in the Kali Yuga
232:2|praise of Vishnu,.|praise of Vishnu.
# 233 (pages n753-n754)
233:1|Slita said|Suta said
233:1|each Kalpa. will follow a, rainless|each Kalpa will follow a rainless
233:1|by absorbing' all|by absorbing all
233:1|(Pata-Jas.|(Patalas).
233:1|will-originate from the-mouth|will originate from the mouth
233:1|Tims sleeping|Thus sleeping
233:1|create the-universe.|create the universe.
233:2|Natural dissolation. of the universe (Annihilation, of Nature.)|Natural dissolation of the universe (Annihilation of Nature.)
233:2|the G-od'Hari,|the God Hari,
233:2|with, its|with its
233:2|own, Self.|own Self.
233:2|have-attained|have attained
233:2|with tfo fierce|with the fierce
233:2|which, bring filled|which, being filled
233:2|complex tion|completion
233:2|the Water,|the water,
233:2|water,"and from|water, and from
234:1|Suta said:-Knowing|Suta said:—Knowing
234:1|physiological; the wise one( conversant|physiological, the wise one, conversant
234:1|in the coarse of|in the course of
234:1|twelve days The|twelve days. The
234:1|water Containing sesame, which his friends orrer Unto him|water containing sesame, which his friends offer unto him
234:1|goes to heaven-, through|goes to heaven, through
234:1|into the Womb|into the womb
234:1|a fo'rthy gelationous|a forthy gelationous
234:1|in its body-, which|in its body, which
234:1|limbs, ringers etc., are found to Sprout up|limbs, fingers etc., are found to sprout up
234:1|From the merit of his birth|From the moment of his birth
234:1|and 'death—these|and death—these
234:1|stages of existence-) arid human|stages of existence, and human
234:1|a degraded 'person,|a degraded person,
234:1|in this life-, shall|in this life, shall
234:1|be re-born -as a gnat|be re-born as a gnat
234:1|cotton will be re-b rn as|cotton will be re-born as
234:1|stealer of pig-ments|stealer of pigments
234:1|will be re born as an eunuch|will be re-born as an eunuch
234:1|as a Harita bird j a watervstealer will be ce-b,orn|as a Harita bird; a water-stealer will be re-born
234:1|speaking ill,of the gods|speaking ill of the gods
234:1|service p the gods|service of the gods
234:1|A'lyantika|A'tyantika
235:1|cease to exist- This|cease to exist. This
235:2|extinguish his; Karma|extinguish his Karma
235:2|rules of self-control'.|rules of self-control).
235:2|two kinds' of|two kinds of
235:2|Contentment, bins won|Contentment, bliss won
235:2|A Tight (laghu)|A light (laghu)
235:2|ten m&tras|ten matras
235:2|intermediate form.,|intermediate form,
235:2|full Franayima,|full Pranayama,
235:2|Sagarbhit Pranavama|Sagarbha Pranayama
235:2|upon any-definite|upon any definite
235:2|augmented beat|augmented heat
235:2|press his. genitals|press his genitals
235:2|conversant with, the|conversant with the
235:2|in Pranayima to|in Pranayama to
235:2|eight Matris.|eight Matras.
235:2|within (his heart|within his heart
235:2|eye brows- These|eye brows. These
235:2|Dharana;or points|Dharana or points
235:2|As 6re is cast|As fire is cast
235:2|and Makara (M;,|and Makara (M),
235:3|light whidi is|light which is
235:3|Tanmitra of sight|Tanmatra of sight
235:3|Tanmitra of sound|Tanmatra of sound
235:3|devoid of tongiift|devoid of tongue
235:4|do under -.the influence|do under the influence
235:4|He if. not bound|He is not bound
235:4|of intfir-uterine|of inter-uterine
235:4|The (purification|The purification
235:4|by meanss of|by means of
235:4|Dhruva by "devoutly|Dhruva by devoutly
235:4|the purification, of heart|the purification of heart
236:1|or; the commands|or the commands
236:1|listening to 'discourses|listening to discourses
236:1|(Mahi Bhagavdta-.|(Maha Bhagavata).
236:1|is a Bhigavata.|is a Bhagavata.
236:1|upon a Brihmana|upon a Brahmana
236:1|or adored ' by|or adored by
236:1|To say" I am thine"|To say "I am thine"
236:1|to say" dread not"|to say "dread not"
236:1|the all-peivading|the all-pervading
236:1|called Ekintins|called Ekantins
236:1|majr it pleasure|may a pleasure
236:1|heart, whea I|heart, when I
236:1|the ali-pervading|the all-pervading
236:1|He Who has faith|He, who has faith
236:1|service, his practised|service, has practised
236:1|all pieties even|all pieties, even
236:2|who is not. true|who is not true
236:2|the full-riseri,|the full-risen,
236:2|He, vhose|He, whose
236:2|stand On their|stand on their
236:2|Vaishnavaswith|Vaishnavas with
236:2|all nfen except|all men except
236:2|ocean of phenomena of what good|ocean of phenomena. Of what good
236:2|(contem plates)|(contemplates)
236:2|two ambrosia! fruits, One|two ambrosial fruits, one
236:2|rebound'in joy|rebound in joy
236:2|the fact that). "a Vaishnava|the fact that) "a Vaishnava
236:2|, wlio abused|, who abused
236:2|thinking-of him and. were|thinking of him and were
236:2|what wonder: is|what wonder is
236:2|who, lasted with|who, lashed with
237:1|by all-the regions|by all the regions
237:1|the lord, wbp,|the lord, who,
237:1|does not bpv down|does not bow down
237:1|Chandala ilit: eater|Chandala (lit: eater
237:1|unto NArAyana.|unto Narayana.
237:1|the Mantra" Salutation unto Narayana"|the Mantra "Salutation unto Narayana"
237:1|shall da well|shall do well
237:1|two Bounds|two sounds
238:1|sin of Brihmanicide|sin of Brahmanicide
238:1|hell, as ' why|hell, as 'why
239:1|greatest ®f austerities|greatest of austerities
239:1|contemplate MAdhava|contemplate Madhava
239:1|is the. highest|is the highest
239:1|contemplation of VAsudeva|contemplation of Vasudeva
239:1|destroys tit. consumes)|destroys (lit. consumes)
239:1|The sin, winch|The sin, which
239:1|thousand Praniyamas|thousand Pranayamas
239:1|is tne real phase|is the real phase
239:1|deviates [from|deviates from
239:1|or a Noma,|or a Homa,
239:2|of Brihmanas,|of Brahmanas,
239:2|of Durvdsa's|of Durvasa's
239:2|destruction of Madhu|destructor of Madhu
239:2|Dliarand (comprehension);|Dharana (comprehension).
239:3|Chandala's -boiled race|Chandala's boiled race
239:3|in bis. heart...A man. constantly|in his heart...A man constantly
240:1|a man 'is not bound|a man is not bound
240:1|what wondenis there|what wonder is there
240:1|becomes art awakened|becomes an awakened
240:1|upon Govinda it is|upon Govinda; it is
240:1|that a man( by|that a man, by
240:1|effulgent Vishnu Consumes|effulgent Vishnu consumes
240:1|even bis abusers|even his abusers
240:1|son of EJamaghosa,)|son of Damaghosa,)
240:1|such as Brahma.,|such as Brahma,
241:3|of all Creatures.|of all creatures.
241:3|hard as 'thunder-bolts.|hard as thunder-bolts.
241:3|back the 'splendour|back the splendour
241:3|upon byahankara,|upon by Shankara,
241:5|Suta said Having|Suta said:—Having
241:6|The MAtrik&s, whom|The Matrikas, whom
241:7|the Matrikisto be|the Matrikas to be
241:7|The sol-controlled|The solf-controlled
241:7|I meditate nipon|I meditate upon
242:2|with fcis countenance|with his countenance
242:3|the wine of, power|the wine of power
242:3|eternal Vishttii,|eternal Vishnu,
242:3|of rridrtality;|of mortality;
242:3|who cons-, tantly|who constantly
242:3|Vishnu, Who knows|Vishnu, who knows
242:3|without any Substitute|without any substitute
242:3|Vishnu, Who is without|Vishnu, who is without
242:3|sprung from ho seed|sprung from no seed
242:3|waves I propulsions|waves (propulsions
242:3|He; who with|He, who with
242:3|He, whoconstantly|He, who constantly
242:4|The bull ensigned|The bull-ensigned
242:4|Vishnu, iiairaied by Mahadeva, tomes by|Vishnu, narrated by Mahadeva, comes by
242:3|who Constantly|who constantly
242:3|constantly Contemplates|constantly contemplates
243:2|Death nothing is rare|Death; nothing is rare
243:2|for his benefit;|for his benefit.
243:2|premature death-a devotee|premature death—a devotee
243:2|god Nfarayana,|god Narayana,
244:2|describe to roe,|describe to me,
244:3|said:—-Hear|said:—Hear
244:3|lotus flowers-around|lotus flowers around
244:3|who lis on|who lies on
244:3|discus-vi aiding|discus-wielding
244:3|the hifhe°t joy|the highest joy
244:3|all knowledge,. to|all knowledge, to
244:3|Keslii and|Keshi and
244:3|Garudaensigned|Garuda-ensigned
244:3|the sou of Devaki|the son of Devaki
244:3|killer of Vina,|killer of Vana,
244:3|phen omepa|phenomena
244:4|themystic tortoise|the mystic tortoise
244:4|of the ascendency of|of the pendency of
# print p772 has "dieties"
244:4|and the deities that|and the dieties that
244:4|and the tirahmarshis|and the Brahmarshis
244:4|Vasu-s Rudras|Vasus, Rudras
244:4|the Gandhaivas|the Gandharvas
244:4|Siddhas, Pitrzs,|Siddhas, Pitris,
244:4|implements qf sacrifice|implements of sacrifice
244:4|anima) Jn fire|animal in fire
244:4|region of tylaha;|region of Maha;
244:4|Self, Q Lord.|Self, O Lord.
244:4|secpndless|secondless
244:4|mind comprehended not|mind comprehendeth not
244:4|with offering! of|with offerings of
244:4|etc. E,e graciously|etc. Be graciously
244:4|divine worship. have not been, able|divine worship. I have not been able
244:4|inefficiency. "Day and|inefficiency. Day and
244:4|O lord.! do not|O lord. I do not
244:4|delight ts in thee O lord|delight is in thee, O lord
244:4|all desires?' Who is therein the|all desires? Who is there in the
244:5|universal preceptor,. is|universal preceptor, is
244:5|this hymn., thrice|this hymn, thrice
244:5|sonless man. obtains|sonless man obtains
244:5|gets-rid|gets rid
244:5|obtains erudition-,|obtains erudition,
244:5|recur to. a man|recur to a man
244:5|religious-rites|religious rites
244:5|propelled ao do|propelled to do
244:5|who has. not|who has not
244:5|who resides. in|who resides in
244:5|comprehend in. their|comprehend in their
244:5|is the-sole|is the sole
244:5|offerings. to! the flowers|offerings of the flowers
244:5|all-will h.essing|all-witnessing
244:6|whose niind|whose mind
244:6|all de&ireaj constantly|all desires, constantly
244:6|pure, original) secondless|pure, original, secondless
244:6|freed frorn|freed from
244:6|abjuring all Company takes recourse to, Vasudeva|abjuring all company takes recourse to Vasudeva
244:6|absolute purity the lord|absolute purity, the lord
244:6|of the universe is freed|of the universe, is freed
244:6|emancipated self;|emancipated self.
243:1|birthless, undecaing,|birthless, undecaying,
243:1|be perceived' only|be perceived only
243:1|with the inner' sense|with the inner sense
243:1|as th Ego|as the Ego
243:1|manifestations of Vishnuj|manifestations of Vishnu,
245:1|Fefeahivia said|Brahma said
245:1|discourse oh the|discourse on the
245:1|(as lightnings in fire; and|(as lightning), in fire, and
245:1|bodily Strength|bodily strength
245:1|worshipped; in a special way|worshipped in a special way
# print p776 has no "(" before "knowledge)"
245:1|(action,) and J11S.ua knowledge)'|(action) and Jnana knowledge)
245:1|From tlie desire|From the desire
245:1|sound etc.',|sound etc.,
245:1|genitals,' belly|genitals, belly
245:1|liien's goods,'|men's goods,
245:1|does not look' upon|does not look upon
245:1|lustful eyes',|lustful eyes,
245:1|who lias controlled|who has controlled
245:1|practice of austerities'|practice of austerities
245:1|of the iriind,|of the mind,
245:1|(cognition on|(cognition) on
245:1|is called Dtiyanam|is called Dhyanam
245:1|external wqrfd,'|external world,
245:1|state of peifect q-uisence|state of perfect quisence
# print p776 has "opinon"
245:1|this is the opinion|this is the opinon
245:1|'w'her'efrom.'|'wherefrom.'
245:1|The state' called|The state called
245:1|perceive the object of|perceive the objects of
245:1|(un-impregnated.)|(unimpregnated.)
245:1|thirty-six Matris|thirty-six Matras
245:1|twenty-four Matr&s|twenty-four Matras
245:1|strong attach ment|strong attachment
245:1|practising a Prinayama|practising a Pranayama
245:2|universe except, the|universe except the
245:2|Knowledge! is|Knowledge is
245:2|concentration of theind|concentration of the mind
245:2|who, illuminated; with|who, illuminated, with
245:2|upon Hari; those/ who|upon Hari; those, who
246:1|one is" do acts"|one is "do acts"
246:1|other is" renounce acts."|other is "renounce acts."
246:1|take re-. course|take recourse
246:1|it is dis-. embodied,|it is disembodied,
247:1|cavity of the ' heart|cavity of the heart
247:1|(Kshetrajna that|(Kshetrajna), that
247:1|becomes i emancipated|becomes emancipated
248:1|said;—O Arjuna|said:—O Arjuna
248:1|external World,|external world,
248:1|eternal virtue-Acquisition|eternal virtue. Acquisition
248:1|that ' I am Brahma ' lead|that 'I am Brahma' lead
248:2|Was A said|Vyasa said
248:2|purify-, ing,|purifying,
248:2|absolved ol all sin|absolved of all sin
`;
// END GARUDA_READ

// BEGIN GARUDA_CHECK
// A second reading against the page images where the first had too few of them, and the final sample's fixes. Format
// as garudaRows, applied after GARUDA_READ, in the numbering GARUDA_READ leaves.
const GARUDA_CHECK = String.raw`
# check B: chapters 59-83
# page n184: speck above "marks", no comma (Google OCR reads none)
63:3|Linear marks, indicate|Linear marks indicate
# page n184 prints "Pattiça" (c with cedilla); accent dropped by the convention
63:3|trident or Pattiga,|trident or Pattica,
# pages n192-n193: line-end "fore-/heads", "eye-/brows"; the book writes these hyphenated
65:24|bent down eyebrows,|bent down eye-brows,
65:25|crescent-shaped foreheads,|crescent-shaped fore-heads,
65:25|triangular foreheads,|triangular fore-heads,
# page n198: capital G
67:1|the Fire-god,|the Fire-God,
# page n206: the dot after "of" sits below the line, a speck
68:12|otherwise possessed of. any|otherwise possessed of any
# page n214 prints "or" at the line end (G reads "or")
70:5|stained, of sandy|stained, or sandy
# page n230 has a speck over the comma; Google leaf g229 prints a plain comma
81:1|departed souls; fully|departed souls, fully
# page n232 ends with a full stop
81:7|Svamitirtham,|Svamitirtham.
# page n235 prints "substan-/cial"
82:6|substantial tokens|substancial tokens
# page n234 has a full stop
82:3|of Keekata, Misguided|of Keekata. Misguided
# page n193: comma after "marks"; no semicolon before the dash
65:28|long marks five|long marks, five
65:28|understanding;—these|understanding—these
# page n175: no comma
59:5|fifth day of a fortnight, is|fifth day of a fortnight is
# page n230 (and Google g229): lower-case "sanctum"
81:1|blessed Sanctum|blessed sanctum
# page n244 (leaf of 83:21) prints a comma after "supposed"
83:21|is supposed to discharge|is supposed, to discharge
# page n234: lower-case "lotus"
82:3|several Lotus flowers|several lotus flowers
# page n244: comma-like mark after "Bramhanas" (D G R also see a mark)
83:25|The Bramhanas on such|The Bramhanas, on such
# page n177: line-end "Amrita-/yoga", "Vishkumbha-/yoga"; in-line forms on the page are hyphenated (Shula-yoga, Siddhi-yogas). Judgement call.
59:7|called Amritayoga|called Amrita-yoga
59:7|Vishkumbhayoga lasts|Vishkumbha-yoga lasts
# page n230: line-start "sanctuaries" has an x-height s (lower-case)
81:1|pools and Sanctuaries|pools and sanctuaries
# page n237: comma after "deity" (same mark shape as the comma after "Gaya" on the line above)
83:1|lotus-eyed deity is enough|lotus-eyed deity, is enough
# check E: chapters 178-215
# page n565: printed "Madhvalukas" (a with accent)
178:1|Madhvilukas|Madhvalukas
# page n574: no comma, the mark at the line start is a speck
181:2|trees, (lit|trees (lit
# page n581: printed "Vataja" (a with accent)
182:2|Vitaja|Vataja
# page n581, n582: printed "Nidanam" (a with accent)
182:3|Niddnam|Nidanam
183:1|Niddnam|Nidanam
# page n589: printed "Daha" (a with accent)
184:5|Diha|Daha
# page n597: printed typo "amrked"
188:1|is marked by an excruciating headache, catarrh|is amrked by an excruciating headache, catarrh
# page n590: printed typo "etc,."
185:1|(Urticaria) etc.|(Urticaria) etc,.
# page n611: lower-case "hairs"
192:3|sparse Hairs|sparse hairs
# page n615: printed "Matsandika" (a with circumflex)
192:5|Matsandiki|Matsandika
# page n614: printed "Piyalam"
192:5|Piyilam|Piyalam
# page n605: no comma after creaking or smashing (specks)
191:4|a creaking, sound|a creaking sound
191:4|as well as smashing, of|as well as smashing of
# page n580: printed "etc,." (seen on image)
181:11|tetanus, fever, etc.|tetanus, fever, etc,.
# page n599: no comma after "is" (speck); fine-topped hyphenated at line end
189:1|which is, usually found|which is usually found
# page n602: speck read as semicolon
189:1|Erysipelas, paralysis; stiffness|Erysipelas, paralysis, stiffness
# page n603: lower-case "one"
190:2|also One of|also one of
# page n607: "Proper antidotes" only begins a printed line (no paragraph indent)
192:2|^|
# page n613: no semicolon after "appetising"
192:5|are appetising; and|are appetising and
# page n615: no comma after "retained in"
192:5|retained in, the system|retained in the system
# page n615/n616: lower-case "curative"
192:5|proves Curative|proves curative
# page n616: printed typo "parchifyiug" (turned n)
192:5|is parchifying and Vayu generating|is parchifyiug and Vayu generating
# pages n618-n619: printed "sugar" (no doubled s)
193:2|of ssugar and|of sugar and
193:3|Pathya taken with ssugar|Pathya taken with sugar
193:3|Vasa taken with ssugar|Vasa taken with sugar
# page n619: printed "Vasa" plant; "his life."
193:3|a Vasi plant|a Vasa plant
193:3|despair of his life, A|despair of his life. A
# page n619/n620: printed "acquires"
193:3|disease and acquire a godly|disease and acquires a godly
# page n621: comma after Krishna
193:4|parts of Krishna and five|parts of Krishna, and five
# page n621: printed "Nagavala" (final a with circumflex)
193:4|Roots of Nagavali|Roots of Nagavala
# page n628: printed "Gamvirika" (a with accent)
194:1|Gamviriki|Gamvirika
# page n628: "and / and Dhanyakam" is printed twice across the line break
194:1|Ajaji, and Dhanyakam|Ajaji, and and Dhanyakam
# page n628: speck, not a comma
194:1|Clarified, butter|Clarified butter
# page n628: "Triphala" (a with accent)
194:1|Triphald, Arishta|Triphala, Arishta
# page n630: comma after rocksalt
194:1|and rocksalt pasted with the expressed|and rocksalt, pasted with the expressed
# page n630: printed "Lakshana" (final a with circumflex)
195:1|Lakshani-juice|Lakshana-juice
# page n635: printed "Mulakam." with a full stop
196:3|Mulakam, Devadaru|Mulakam. Devadaru
# page n636: printed "A'mratakam"
196:3|A'mritakam|A'mratakam
# page n639: printed "Shatapushpa" (a with circumflex)
197:1|viz., Shatapushpi, Devadaru|viz., Shatapushpa, Devadaru
# page n639: "Prasarini" (a with circumflex)
197:1|Prasirini|Prasarini
# page n640/n641: long-a letters read as i or A: Valaka, Patha, Devadaru, Valakam
198:2|Musta, Vilaka, Ushira and Chandana|Musta, Valaka, Ushira and Chandana
198:2|Shunthi, VAlakam|Shunthi, Valakam
198:2|A decoction of Vilaka, Ushira, Pathi,|A decoction of Valaka, Ushira, Patha,
198:2|and Devadiru|and Devadaru
# page n643: printed "Bhallatakam" (a with circumflex)
199:2|Bhallitakam|Bhallatakam
# page n643: comma after "Jati flowers"
200:1|Jati flowers Usha|Jati flowers, Usha
# page n649: printed "Pahihi, Pahihi" (a with accent) both times
200:3|Pihihi, Pahihi|Pahihi, Pahihi
# page n651: a damaged R, read as K
201:2|Om Kudram|Om Rudram
# page n652: printed "Sugandha" (a with circumflex) here, "Sugandhi" later
201:2|paste of Sugandhi, Haridra|paste of Sugandha, Haridra
# page n658: printed "com-possed"
205:1|Tilak-mark composed|Tilak-mark compossed
# page n658: printed "auspecies"
205:1|under the auspices|under the auspecies
# page n663: printed "By a taking" (keep); "Sugar" capital (keep). page n664: "Indra-varuni" lower v (keep)
# page n666: "Sahadeva" (a with circumflex)
208:2|Vacha and Sahadevi|Vacha and Sahadeva
# page n667: "Ashvagandha", speck only; page n668: "Loss" capital L (keep)
# page n668: speck after Haridra, not a full stop (kept)
# page n669: printed "Danta-Sharkara" (a with circumflex)
209:1|Danta-Sharkari|Danta-Sharkara
# page n670: printed "taken wite thrice" shows a broken h; kept as is
# page n672: printed "infllammation"
211:1|pus or inflammation|pus or infllammation
# page n673: printed "influnces" (keep); "Vrahmadandi" (keep)
# page n673: paragraph "O Hara, Palasha" is printed indented (already separate)
# page n674: printed "efficacacious" (keep), "month" (keep)
# page n676: printed "composed Kharam" (keep)
# page n677: printed "Triphala" (a with circumflex)
213:1|Triphali and Pippali|Triphala and Pippali
# page n671: printed "Shravana" (a with circumflex)
210:1|month of Shrivana|month of Shravana
# page n647: printed "Pashana-Bhedakam" (a with circumflex)
200:1|Pishana-Bhedakam|Pashana-Bhedakam
# page n648: a small dot after "spots", not a comma
200:1|the spots, with strips|the spots with strips
# check F: chapters 216-226
# page n684: "Vishala" (long a's)
217:1|Vishila|Vishala
# page n685: "Vicharchika" (final long a)
217:1|Vicharchiki|Vicharchika
# page n692: "Narayanaya" (long a's); the current text has an ampersand
221:1|Nar&yanaya|Narayanaya
# pages n695 and g704 both print a period after navel (print typo, or a comma with no tail)
222:3|heart and navel, shining|heart and navel. shining
# page n696: space goes before the opening quote
222:4|Mantra" Kshaum"|Mantra "Kshaum"
# page n698: "Tripurâ Vidyâ"; the long a came in as an apostrophe
223:1|Tripura' Vidya|Tripura Vidya
# page n699: "Kshetrapâlas"
223:2|Kshetrapilas|Kshetrapalas
# page n705: "Sânnipâtika"
226:2|Sannipitika|Sannipatika
# page n706: printed typo "medinm" (G and D read it too)
226:2|through the medium of water|through the medinm of water
# page n704/n705: "mouse-" / "coloured" broken at the line end; compound like "short-eared"
226:1|mousecoloured|mouse-coloured
# page n707: "Sânnipâtika"
226:2|Sinnipatika|Sannipatika
# page n707: lower-case s (blotted), and a speck after "decoction"
226:2|made Saturated|made saturated
226:2|decoction' of|decoction of
# page n709: "Triphalá"
226:3|Triphald|Triphala
# check Z (lead): residue found by a pattern scan after all readings
# page g412: "the God-/dess Parvati" (Cornell leaf damaged there)
137:2|Goddess ParVati,|Goddess Parvati,
# page n414: line ends "Bhanandana", next line "was Vatsapriti"
138:1|Bhanandana wasVatsapriti.|Bhanandana was Vatsapriti.
# page n670: "with" printed with a damaged h (check E)
209:1|taken wite thrice|taken with thrice
# final sample (60 verses against the page images): the defects found, fixed
# page n119: "Vayu"
40:16|Vaytt|Vayu
# page n477 / g476: comma at the line end
155:4|dyspnoea thirst|dyspnoea, thirst
# page g131: no apostrophe (speck on n130)
45:6|Dwara'ka|Dwaraka
# page n503 / g502: full stop
160:10|called Gulma:|called Gulma.
# page 501 (DLI d516): printed "effiorescences"
164:4|efflorescences|effiorescences
# page n573 / g582: printed "tyne"
180:2|converted into a type of Bhagandara|converted into a tyne of Bhagandara
# page g627: comma
193:2|mucous stool;|mucous stool,
# page n763 / g772: printed "hghest"; full stop after "gods"
236:1|the highest bliss|the hghest bliss
236:1|god of gods, May|god of gods. May
# page g377: no stop after "shall"; "Brahmanas"; full stop after "closed"
117:2|shall. worship|shall worship
117:2|Brdhmanas|Brahmanas
117:2|closed, The Vratam|closed. The Vratam
# page g517: comma after "symptoms"
163:3|the symptoms which mark|the symptoms, which mark
# page n759: "Kumbhakam"
235:2|Kumbliakam|Kumbhakam
# review (Fable, on the page images) and lead
229:1|Brahrtianas|Brahmanas
240:1|his Self a matt gets|his Self a man gets
# page n383: "barley gruel, milk, curd or ..." ... "region of Vishnu."
121:3|barley gruel, milky curd|barley gruel, milk, curd
121:3|the region of Vishnu,|the region of Vishnu.
# page n657: "haemorrhage" (ae as 205:1)
204:1|arrests hemorrhage|arrests haemorrhage
# page n120: "mangoe" as printed
41:3|a mango leaf|a mangoe leaf
# page g522: comma after "sensation"
164:5|extremely itching sensation and which|extremely itching sensation, and which
77:1|( Himalayas )|(Himalayas)
# speaker lines in small capitals are written in title case (the print's own spellings kept: Bramha, Ajnavalkya, Dhanvatari, Kumar)
199:1|THE DEITY said|The Deity said
247:1|THE GOD said|The God said
248:1|THE GOD said|The God said
244:3|Brahma' said|Brahma said
# verse-final commas at 2:9, 46:1, 139:9 are printed (n26, n132, n422); 151:1 ends with a stop (n466); 46:1 "viz." (n132)
151:1|hiccough and dyspnoea,|hiccough and dyspnoea.
46:1|etc, viz, Apa|etc, viz. Apa
`;
// END GARUDA_CHECK

// BEGIN GARUDA_SWEEP
// After review: every word not in the word lists, every rare spelling of a name, every ae/oe word, and every place the
// other OCRs still read differently, settled on the page images; plus a second line-by-line image reading of the
// chapters the CHECK pass had not covered. Format as garudaRows, applied last, in the numbering GARUDA_CHECK leaves.
const GARUDA_SWEEP = String.raw`
# sweep A: chapters 1-58
# n30: "Om, Um,"
2:19|Om, Urn,|Om, Um,
# n30: italic "Bhagavan.*"
3:1|Bkagavan|Bhagavan
# n46: Meditating "I am Vishnu"
8:3|Meditating" I am|Meditating "I am
# n55: "Vishalaksha" followed by a footnote dagger
13:3|Vishalakshat do|Vishalaksha do
# n57: "(Japa)"
15:2|recitation Japa)|recitation (Japa)
# n67: "Dharaka" followed by a footnote dagger
15:13|Dharakat and|Dharaka and
# n76: meditated "I am Garuda" / say "Destroy poison, &c."
19:11|meditated" I am|meditated "I am
19:11|say" Destroy|say "Destroy
# n86 and g82: "maternal grand-fathers." and "Ham," (broken m), not "Hanj"
23:5|maternal grand-fathers;|maternal grand-fathers.
23:5|Hanj,|Ham,
# n87 and g83: no semicolon after "Vagvishudhaya" (line end)
23:6|Vagvishudhaya;|Vagvishudhaya
# n89: with the mantram "Hram, Hrum, Sas."
23:7|mantram" Hram|mantram "Hram
# n94: Having meditated "I am Vishnu"
31:7|meditated" I am|meditated "I am
# n98: with the mantram "Am, Kshroum, Ram"
32:6|mantram" Am|mantram "Am
# n99: "Om, um, salutation"
32:6|Om, urn,|Om, um,
# n109: "water of Kuca blades" (c with cedilla; no accents kept, as 6:1)
36:1|Kuga blades|Kuca blades
# n92: "Om, shram, salutation unto the heart"
30:7|Om, sham, salutation|Om, shram, salutation
# n123: "that of wool" (the mark after "of" is a speck)
43:2|that of' wool|that of wool
# n128: "I shall / describe" (comma is a speck at the line start)
45:1|I shall, describe|I shall describe
# n129: "a small ring-like mark, is of"
45:5|small ring-like mark is|small ring-like mark, is
# n149: "becomes a house-/holder"; the page's word is house-holder
49:3|becomes a householder in two ways|becomes a house-holder in two ways
# n126: the space after the opening quote is only typesetting
43:8|say] " For|say] "For
# n132: "north-/west corners" (line-end hyphen of a hyphenated word)
46:1|and northwest corners|and north-west corners
# n133: "store-/room" (line-end hyphen)
46:3|storeroom|store-room
# n138: "octagon-/shaped"
47:6|octagonshaped|octagon-shaped
# n142: "north-/west quarter"
48:2|northwest quarter|north-west quarter
# n146: "from which" (lower-case w)
48:5|from Which|from which
# n55: "O Janarddana" (a-circumflex read as i; accents dropped)
13:3|Janirddana|Janarddana
# n72 and g73: "sweet-speeched" (first e partly blotted on both scans)
18:2|sweet-speched|sweet-speeched
# n92-n93: "pre-/ceptors", line-end hyphen; same word unhyphenated elsewhere in the print
30:7|pre-ceptors|preceptors
# n147: "&c., should"
49:1|&c, should|&c., should
# n151: "pure water" (blot over the w, not a capital)
50:1|pure Water|pure water
# n161: "or the kine, one should"
52:1|the kine one should|the kine, one should
# n145: "an auxilliary to them" (print spelling)
48:6|an auxiliary to them|an auxilliary to them
# sweep B: chapters 59-125
# n196 (and Google g195): P of "Prarthiva" blotted in the print, read as B by OCR
66:4|Brarthiva|Prarthiva
# n252: "serpents, birds, or other"
85:1|birds or other|birds, or other
# n258-n259 line break "law-/giver"; elsewhere "law-giver"
87:3|or lawgiver of|or law-giver of
# n260: "paramount soverign"
87:5|paramount sovereign|paramount soverign
# n267: after "regions" only a broken comma, no upper dot
88:7|lower regions; as|lower regions, as
# n267: "fathers'" then a speck, no comma
89:1|fathers', spirits|fathers' spirits
# n268: "wished-for, boon"
89:3|wished-for boon|wished-for, boon
# n269: "forest-/dwellers"
89:6|forest dwellers|forest-dwellers
# n272: comma with a speck above, not a semicolon
89:8|revered by the gods;|revered by the gods,
# n273: "obeisancce to Prajapati" (print typo)
89:12|obeisance to Prajapati|obeisancce to Prajapati
# n279: "Now tell me, Rudra, / whatever"
91:2|me, Rudra whatever|me, Rudra, whatever
# n280: "reflection of that", speck only
92:5|the reflection, of that|the reflection of that
# n283: indented "In the day" after a short line
94:2|SPLIT|In the day, and at morning
# n285: "consecreted"
94:7|consecrated Kusha|consecreted Kusha
# n286: lower-case "sacred"
94:11|the Sacred Mounji|the sacred Mounji
# n287: "having had" (speck only)
95:1|having, had|having had
# n294: "the boys and infants" (specks, no comma)
96:8|the boys, and infants|the boys and infants
# n295: "(Bharavahi-Riti)"
96:11|Bharavabi-Riti|Bharavahi-Riti
# n301: "a laddle"
97:1|a laddie,|a laddle,
# n312: line break "Kush-/manda" (Kushmanda in chapter 105)
100:2|Kush-manda|Kushmanda
# n375: "the votary shall fast"
116:1|the Votary shall fast|the votary shall fast
# n375: "and opulence" lower case
116:1|wealth and Opulence|wealth and opulence
# n377: "A's'vina" at line end, no stop before "the god"
117:1|A's'vina. the god|A's'vina the god
# n379: "powders of freed barley corns"
118:1|powders of fried barley|powders of freed barley
# sweep C: chapters 126-150
# n398: "Dhritarashtra"
129:2|Dliritarashtra|Dhritarashtra
# n397: "S'ridhara;" and"
129:1|S'ridhara;"and|S'ridhara;" and
# n399: colon and dash before the mantra
130:1|reads as follows: "Om|reads as follows:—"Om
# n400: "Bhadra", "Brahmanas"
130:2|Bliadra|Bhadra
130:2|Bralunanas|Brahmanas
# n406: period after Ayodhya
132:3|at Ayodhya, Kaushika|at Ayodhya. Kaushika
# n407: "Vasat," (t broken)
133:2|Svaha, Vasa, Hum|Svaha, Vasat, Hum
# n410: the mark after S'ravana is the macron, not an apostrophe
136:2|S'ravana', is called|S'ravana, is called
# n412: "Pushya"
137:1|Pusliya|Pushya
# n412: lowercase "worshipped"
137:2|As'vis should be Worshipped|As'vis should be worshipped
# n417: printed with a comma, "Sudars,ana" (print typo, kept)
138:4|Sudars'ana. Sudars'ana begat|Sudars'ana. Sudars,ana begat
# n430: "in the world" (lowercase)
141:5|been in the World|been in the world
# n434: "by Rama,"
143:2|by RSma,|by Rama,
# n439: printed "Krishna,s" (print typo, kept)
145:1|Krishna's espousing|Krishna,s espousing
# n442: "seathing"
145:6|in the scathing sea|in the seathing sea
# n445: "usually" lowercase
146:2|which is Usually detected|which is usually detected
# n445: "night-/keeping" hyphenated at line end
146:2|night keeping|night-keeping
# n445: "bodily Vayu, which"
146:2|bodily Vayuy which|bodily Vayu, which
# n451: "organic Vayu"
147:6|organic VSyu|organic Vayu
# n451: "sporadic.*" (period before the footnote mark)
147:4|Epidemic or sporadic|Epidemic or sporadic.
# n452: "unattented with" (print typo; "attended" reversed the sense)
147:7|fever attended with|fever unattented with
# n452: "Chaitra)*" has no period after the mark
147:6|and Chaitra). Hence|and Chaitra) Hence
# n455: printed "succcessive"
147:8|the successive fundamental|the succcessive fundamental
# n456: oe ligature
147:9|dyspncea|dyspnoea
# n456: "(blood). viz.,"
147:9|(blood), viz.,|(blood). viz.,
# n441: printed "ot" (print typo)
145:6|preceptor of the race|preceptor ot the race
# n458: ligature "AEtiology"
148:1|on the Etiology|on the Aetiology
# n459: printed "passages. such" (print typo)
148:1|downward passages, such as the anus|downward passages. such as the anus
# n461: "throat, and a non-relish"
149:1|in the throat and a non-relish|in the throat, and a non-relish
# n462 and g461: "spitting, or"
149:3|while spitting; or|while spitting, or
# n462 and g461: "dyspnoea, and" (no hyphen)
149:3|dyspnoea-, and|dyspnoea, and
# n463 and g462: "distempers, if"
149:4|distempers if|distempers, if
# n463: ligature "AEtiology"
149:4|ends the Etiology|ends the Aetiology
# sweep D: chapters 151-177
# n469 (printed 448) and Google g468: "extremities / dysentery, blood-spitting" (no comma after extremities)
152:3|extremities, dysentery; blood|extremities dysentery, blood
# n473 (452): print "is fouud to result" (turned n)
154:1|is found to result|is fouud to result
# n482 (461): "eyes and face of / of the patient" (doubled word in print)
156:6|face of the patient|face of of the patient
# n482 (461): "suppuration of the growths," (dot after suppuration is a speck)
156:6|suppuration, of the growths|suppuration of the growths
# n482 (461): "secrete a thick" (checked, no row). n483 (462): print "drawiug pain"
156:6|drawing pain|drawiug pain
# n483 (462): "feebler every / day", two words, no hyphen
156:6|feebler everyday|feebler every day
# n485 (464): "Polypi, which are found"
156:6|Polype which are found|Polypi, which are found
# n485 (464): "(condylomatous growths)"
156:6|condylomatotls|condylomatous
# n486 (465): "day-sleep," with comma at line end
157:1|day-sleep keeping|day-sleep, keeping
# n487 (466): "epiliptic fits"
157:3|dyspepsia fever, epileptic|dyspepsia fever, epiliptic
# n488 (467): "Kaphaja- / type" (hyphenated compound, as elsewhere)
157:4|the Kaphajatype|the Kaphaja-type
# n488 (467): no period after "charged with mucous"
157:4|charged with mucous. All|charged with mucous All
# n488 (467): "Sannipatika- / type"
157:4|Sannipatikatype|Sannipatika-type
# n489 (468): "on the AE-ligature tiology"
158:1|the (Etiology|the Aetiology
# n490 (469): no period after "difficulty"
158:2|and difficulty. A long|and difficulty A long
# n490 (469): "usually become, small,"
158:2|usually become small|usually become, small
# n493 (472): "Ushna Vata"
158:7|Ushna Vaja|Ushna Vata
# n494 (473): print "distessing symptoms"
159:5|are the distressing symptoms, which are found to supervene|are the distessing symptoms, which are found to supervene
# n495 (474): print "a case of Maha due to the action of the deranged Pittam"
159:5|Meha due to the action of the deranged Pittam|Maha due to the action of the deranged Pittam
# n502 (481): "an itiching sensation"
160:6|with an itching sensation|with an itiching sensation
# n505 (484) and Google g504: "in the mamme" (no ligature, one e)
160:14|in the mammae|in the mamme
# n508 (487): "defication"
161:2|towards defecation|towards defication
# n508 (487): OE ligature, "Oedematous"
161:2|(Edematous swelling|Oedematous swelling
161:4|edematous swelling|oedematous swelling
# n509 (488): "Tridoshaja"
161:4|Tridoskaja|Tridoshaja
# n509 (488): "found to appaer"
161:7|found to appear|found to appaer
# n510 (489): "Parisravyo-/dara" (line-end hyphen)
161:9|Parisravyojdara|Parisravyodara
# n511 (490): "for food. are" (period in print)
161:9|for food, are|for food. are
# n511 (490): oe ligature, "oedamatous"
161:9|cedamatous|oedamatous
# n513 (492): "dyspnoea. earache" (period in print)
162:2|attended with dyspnoea, earache|attended with dyspnoea. earache
# n514 (493) and g513: "limbs and crgans" (print typo), "in this disease. gives" (period in print)
162:6|limbs and organs|limbs and crgans
162:6|in this disease, gives rise|in this disease. gives rise
# n515 (494): oe ligature
162:7|leucorrhcea|leucorrhoea
# g520 (499): "sinful acts or Karma, are sent"
164:1|or Karma are sent|or Karma, are sent
# g520 (499): "the absence, or / discharge, of"
164:1|the absence or discharge,|the absence, or discharge,
# g523 (503): "Kush- / tham" is a line-end hyphen
164:7|as Kush tham|as Kushtham
# n516 (505): "affections (Kushtham)" (opening bracket faint but present)
165:2|affections Kushtham)|affections (Kushtham)
# n518 (507): "(AE-ligature tiology)"
166:2|Nidanam (Etiology)|Nidanam (Aetiology)
# n519 (508): "at other times."
166:5|troubles at other time.|troubles at other times.
# n525 (514): "hemicrania, epileptic, fits, vertigo" (stray print comma)
167:5|hemicrania, epileptic fits|hemicrania, epileptic, fits
# n528 (517): "action of the deranged Vayu" (Dalana)
168:3|deranged Viyu|deranged Vayu
# n530 (519): "is called Talvarvuda" and "Talupupputa" (a with circumflex)
168:5|Tilvarvuda|Talvarvuda
168:5|Tilupupputa|Talupupputa
# n531 (520): print "oesophagns" (turned u)
168:6|oesophagus|oesophagns
# n534 (523): print "the eflects of blows" (fl for ff)
169:2|the effect of blows|the eflects of blows
# n539 (528): "blood-shot"
170:3|bloodshot aspect|blood-shot aspect
# n543 (532): "to destroy the eye-sight" (lowercase)
171:3|to Destroy the eye-sight|to destroy the eye-sight
# n544 (533): print "with tbe blood"
171:4|with the blood which is the purified|with tbe blood which is the purified
# n547 (536) and g556: print "gradully"
171:6|gradually tend to affect|gradully tend to affect
# n535 (524): "about the lobulus through the eflect of forcibly drawing"
169:4|lobulus through the effect|lobulus through the eflect
# n537 (526): "is called Nasasrava"
170:1|Nasisrava|Nasasrava
# n539 (528): "(Rakta- / Pratis'yaya", compound with hyphen
170:3|(Rakta Pratis'yaya according|(Rakta-Pratis'yaya according
# n550 (539) and Google g559: "of his / ostrils" (the n is missing in the print)
172:1|escaping out of his nostrils. The disease|escaping out of his ostrils. The disease
# n552 (541): "Weakness, vertigo. epileptic fits" (period in print)
173:1|Weakness, vertigo, epileptic fits|Weakness, vertigo. epileptic fits
# n553 (542): "Lohita-Kshaya"
173:3|Lohita-Kshayi|Lohita-Kshaya
# n554 (543): "Suchi-Vaktra"
173:3|Suchi-Vaktri|Suchi-Vaktra
# n552 (541): oe ligature throughout
173:1|(leucorrhcea) due|(leucorrhoea) due
173:1|Pittaja type of leucorrhcea|Pittaja type of leucorrhoea
173:1|Vataja type of leucorrhcea|Vataja type of leucorrhoea
173:1|Sannipatika type of leucorrhcea|Sannipatika type of leucorrhoea
173:1|form of leucorrhcea|form of leucorrhoea
173:1|A case of leucorrhcea|A case of leucorrhoea
# n553 (542): oe ligature
173:3|dysmenorrhcea|dysmenorrhoea
# n563 (552): "Sparsha-hani" (a with circumflex)
177:2|Sparsha-hini|Sparsha-hani
# sweep E: chapters 178-226
# n571: "Avapatika" (a with circumflex in print)
179:1|called Avapitika|called Avapatika
# n573 and g582: the p has lost its descender (looks "tyne"); broken type, not a typo
# n618: "Katuka" (accented a in print)
193:2|Triphala, Katuki and|Triphala, Katuka and
# n629, n630: oe ligature in all four
194:1|attack of leucorrhcea|attack of leucorrhoea
194:1|type of leucorrhcea|type of leucorrhoea
194:1|cures all forms of leucorrhcea|cures all forms of leucorrhoea
194:1|conquer all forms of leucorrhcea|conquer all forms of leucorrhoea
# n631: "Ashvagandha" (circumflex a in print)
195:1|with Ashvagandhi and|with Ashvagandha and
# n644: "O Shankara,"
200:1|O Sliankara,|O Shankara,
# n670: print typo "wite" (h missing), all OCRs agree
209:1|taken with thrice|taken wite thrice
# sweep F: chapters 227-248
# n710 line break "(Mesua-/ferrea)": keep the hyphen
227:1|(Mesuaferrea)|(Mesua-ferrea)
# n711 line break "(Santalam-/albam)"
227:2|(Santalamalbam)|(Santalam-albam)
# n712 page: "Sarja (Indian Saltree" (bracket and t)
227:2|Sarja Indian Sallree|Sarja (Indian Saltree
# n714 "Shikhi-kanthabham"
227:2|Shikhi-kanth&bham|Shikhi-kanthabham
# n715 full stop after Mrittika
227:2|Saurashtra Mrittika, Makshikam|Saurashtra Mrittika. Makshikam
# n717: "case,)" (comma shape, not semicolon)
228:1|(Dative case;)|(Dative case,)
# n719: "predominence" as printed
228:1|the predominance of|the predominence of
# n723: commas after "law" and "knowledge", full stop after "conduct"; printed stop after "charity"
229:1|scriptural law shall|scriptural law, shall
229:1|knowledge performances|knowledge, performances
229:1|good conduct The body|good conduct. The body
229:1|and charity, are the cardinal|and charity. are the cardinal
# n726: no quote mark after Mrittika
229:3|Mrittika" (clay)|Mrittika (clay)
# n737: "A'ditya" with apostrophe
229:14|and Aditya (the sun)|and A'ditya (the sun)
# n739: "Dakshinas"
230:1|proper Dakshinis|proper Dakshinas
# n741: print reads "flee"
231:1|hair or a flea|hair or a flee
# n747: "a stealer of gold" (blotted "of")
231:5|a stealer gold|a stealer of gold
# n748: capitals O are only the print's broken face, lower case
231:6|cow, Or a bone|cow, or a bone
231:6|skin, One shall|skin, one shall
# n748: "Javakam"
231:6|on Jivakam|on Javakam
# n748: print reads "as son as"
231:6|pure as soon as|pure as son as
# n749: "lotus-sprung"
232:1|the lotus sprung deity|the lotus-sprung deity
# n750: "Markandeyam"
232:1|Markandyam|Markandeyam
# n750: "Brahma-Vaivartam," comma, no space
232:1|Brahma- Vaivartam Kaurmam|Brahma-Vaivartam, Kaurmam
# n751: no apostrophe
232:1|represented' by|represented by
# n752: "grief, delusion"
232:2|grief delusion|grief, delusion
# n752: print "Tapsvins"
232:2|Tapasvins|Tapsvins
# n752: "Pishachas"
232:2|as the Pishacha,|as the Pishachas,
# n756: "pig-ments" hyphenated mid-line
234:1|of pigments or vegetables|of pig-ments or vegetables
# n757: quote spacing
235:1|of" me" and" mine" are|of "me" and "mine" are
# n753: no closing parenthesis after "Patalas"
233:1|(Patalas). Clouds|(Patalas. Clouds
# n753: print reads "drought"
233:2|a period of draught|a period of drought
# n765: print reads "occean"
236:2|this ocean of phenomena|this occean of phenomena
# n765: comma after "death"
236:2|the lord of death seeing|the lord of death, seeing
# n766: "all-the" hyphen printed
237:1|by all the regions|by all-the regions
# n769: double quote before "why"
238:1|as 'why have|as "why have
# n771: print reads "comtemplation"
239:1|divine comteniplation|divine comtemplation
# n772: full stop before "A man"
239:3|in his heart...A man|in his heart. A man
# n776: "Brahmas" (printed Brahma with accent)
241:4|thousands of Brahmis|thousands of Brahmas
# n777: "Matrikas"
241:7|the Mitrikis|the Matrikas
# n766-n767: "over-/come" split across pages
236:2|shall over come death|shall overcome death
# n781: "by Narada first related"
244:1|by ftarada first|by Narada first
# n782: "Kshatriya" (broken s)
244:3|the Khatriya race|the Kshatriya race
# n785: comma after "endless"
244:6|the endless originless|the endless, originless
# n787: speck after "of", not a full stop
245:1|quality of. Tamas|quality of Tamas
# lead: second sample (seed 2312) defects, and a long-a check (the OCR read printed a-circumflex as i), on the page images
# n529 / g538: "actionof" printed run together
168:4|due to the action of the deranged Kaphah the tongue|due to the actionof the deranged Kaphah the tongue
# g557: comma at the line end
171:7|hard pustules of|hard pustules, of
# n111: "Chamunda"
38:2|Chamundi|Chamunda
# n219: "Padma-/raga" at a line end; the book prints "Padmaraga"
71:9|Padma-raga|Padmaraga
# n425: "Sushanti"
140:3|Sushinti|Sushanti
# n274: small capitals
89:14|The FATHERS replied|The Fathers replied
# n530: printed "tbrough"
168:5|present through the|present tbrough the
# n773: worn comma
240:1|purity and the gate|purity, and the gate
# n663 "Vishnukranta"; n689 "Chanura"; n713 "Ashvattha"; n725 "Nivara"; n549 "Ardhavabhedaka"; n543 "Ajakajatam"
207:1|Vishnukrinta|Vishnukranta
219:1|Chinura|Chanura
227:2|Ashvatthi|Ashvattha
229:1|Nivira|Nivara
172:1|Ardhivabhedaka|Ardhavabhedaka
171:3|Ajakajitam|Ajakajatam
# chapter openings printed in small capitals, written in normal case
1:1|I SALUTE|I salute
11:1|I WILL|I will
172:1|HEAR me|Hear me
173:1|HEAR me|Hear me
176:1|NOW hear|Now hear
# long-a check
# page n377 (Google g376 reads "Ashada" plainly; Cornell shows a damaged accented a, not an i)
117:1|month of Ashida|month of Ashada
`;
// END GARUDA_SWEEP

// BEGIN GARUDA_FINAL
// A last reading of every page in narrow bands, word by word and mark by mark (commas and stops, print typos kept as
// printed, line-end hyphens, small capitals, long a read as i or d). Format as garudaRows, applied last, in the
// numbering GARUDA_SWEEP leaves.
const GARUDA_FINAL = String.raw`
# final 1: chapters 1-45
# leaf 22: clean
# leaf 23: clean
# leaf 24 (and g25): printed "Anasua." (no y)
1:3|from Anasuya.|from Anasua.
# leaf 25: clean
# leaf 26: printed "Vipras,what" (no space)
2:4|Vipras, what|Vipras,what
# leaf 27: "non-/existent" at line end; the book prints "non-existent" mid-line a few lines up
2:11|existent and nonexistent|existent and non-existent
# leaves 28-29: clean
# leaves 30-31: clean
# leaves 32-33: clean
# leaf 34: opening quote set close to Save
4:6|said ' Save|said 'Save
# leaf 35: clean
# leaves 36-37: clean
# leaves 38-39: clean
# leaves 40-41: clean
# leaves 42-43: clean
# leaf 44 (and g45): printed "adored wlth mantrams" with no comma at the line end
7:9|adored with mantrams,|adored wlth mantrams
# leaf 45: clean
# leaves 46-47: clean (n47 prints 'Mandal a' with a wide gap; left as Mandala, see report)
# leaves 48-49: clean
# leaves 50-51: clean
# leaf 52: clean
# leaf 53: "first-/born" at line end; the book prints "first-born" mid-line on n62
12:11|the firstborn.|the first-born.
# leaf 54: "foot-/steps" at line end; the book prints "foot-steps" mid-line on n38 (6:3)
12:14|(three footsteps)|(three foot-steps)
# leaf 55: clean
# leaves 56-57: clean
# leaves 58-59: clean
# leaves 60-61: clean
# leaves 62-63: clean
# leaf 64: clean
# leaf 65 (and g66): no comma after "car" (the mark under r is a speck on Cornell; Google clean)
15:13|stationed on a car, and|stationed on a car and
# leaf 66 (and g67): no comma after "stationed in a body" (Google shows a stop-like speck; Cornell bare); left as printed without comma
15:13|stationed in a body, and the organizer|stationed in a body and the organizer
# leaf 67: clean (stop after "dream itself" not inked in either scan; kept)
# leaf 68: print typo "dkyana" (italic), kept as printed
16:2|Hari's dhyana,|Hari's dkyana,
# leaf 69: clean
# leaves 70-71: clean
# leaf 72: clean
# leaf 73: "one's" ends the line with no hyphen, "self" starts the next
18:3|bringing one's-self|bringing one's self
# leaves 74-75: clean
# leaves 76-77: clean
# leaves 78-79: clean
# leaves 80-81: clean
# leaf 82: comma after "Hrim" at the line end
23:7|Hram, Hrim Sas,|Hram, Hrim, Sas,
# leaf 83: clean
# leaf 84: clean
# leaf 85: clean
# leaf 86: stop after "Kuvjikayai" before the footnote mark
26:4|unto Kuvjikayai Hrum,|unto Kuvjikayai. Hrum,
# leaf 87: clean (Haim, Im: Cornell speck over the comma, Google plain comma)
# leaves 88-89: clean
# leaves 90-91: clean
# leaves 92-93: clean
# leaf 94: clean
# leaf 95: comma after Om before "salutation unto Ishana"
31:8|Om salutation unto Ishana|Om, salutation unto Ishana
# leaf 96: clean
# leaf 97 (and g98): comma after Vasudeva
31:12|unto Vasudeva the author|unto Vasudeva, the author
# leaf 98 (and g99): no comma after "this" (Cornell speck only)
32:2|listen to this, most|listen to this most
# leaf 99: comma after Om before "salutation unto Ananta"
32:7|tortoise. Om salutation unto Ananta.|tortoise. Om, salutation unto Ananta.
# leaf 100: clean
# leaves 101-102: clean
# leaf 103: lower-case "universe"
33:4|protector of the Universe and|protector of the universe and
# leaf 104: a worn comma at the baseline after "Lam" (Google lacks this page; doubt noted)
34:8|Ram, Lam he should|Ram, Lam, he should
# leaves 105-106: clean
# leaves 107-108: clean
# leaf 109: clean
# leaf 110: lower-case "verse"
36:1|saintly author and Verse one|saintly author and verse one
# leaf 111: clean
# leaf 112 (and g113): no comma after "having" (Cornell speck only)
38:2|O thou having, thy body|O thou having thy body
# leaves 113-114: clean
# leaves 115-116: clean
# leaf 117 (and g118): comma after Hari
40:6|O Hari with water|O Hari, with water
# leaf 118: comma after Om at the line end
40:12|Pratistha. Om Ham,|Pratistha. Om, Ham,
# leaves 119-120: clean
# leaves 121-122: clean (n122 'gods, O' worn: comma on Google, kept)
# leaves 123-124: clean
# leaves 125-126: clean
# leaves 127-128: clean
# leaves 129-130: clean
# leaf 131 (to the end of chapter 45): clean
# final 2: chapters 46-81
# n136: no mark after "which" (Cornell speck only; Google g137 clean)
47:6|which, should|which should
# n138: "temple to him," comma printed
47:7|temple to him attains|temple to him, attains
# n149: "three-/fold" at line end; book prints "three-fold" (next line)
49:4|also threefold—Bhoutika|also three-fold—Bhoutika
# n159: "Dharma-/raja" broken at line end; book prints "Dharmaraja" mid-line (n162)
51:2|Dharma-raja|Dharmaraja
# n171: stop after "Kartika" (Google g170 too)
58:2|month of Kartika, Angsu|month of Kartika. Angsu
# n178: comma after "fifteen years" (worn but present)
60:1|fifteen years that|fifteen years, that
# n182: "two-/fold" at line end; book prints "two-fold" mid-line (49:2, 49:4)
62:1|with twofold|with two-fold
# n184: comma after "Those" at line end
63:3|kings. Those who have|kings. Those, who have
# n186 + Google g185: a stop (not a comma) after "(Palmistry)", lowercase "by" follows; print typo kept
65:1|(Palmistry), by|(Palmistry). by
# n195: "fore-/finger" at line end; book prints "fore-finger" mid-line (same page, 65:29)
65:30|than the forefinger|than the fore-finger
# n200 + Google g199: no comma after "undertaking" (Cornell speck only)
67:5|for undertaking, all|for undertaking all
# n214 + Google g213: printed with a space, "bright ness"; print typo kept
70:3|regards brightness, hardness|regards bright ness, hardness
# n217 + Google g216: no comma after "emeralds"
71:2|emeralds, with his|emeralds with his
# n217 + Google g216: comma after "fire-fly"
71:3|fire-fly should|fire-fly, should
# n222 + Google g221: printed with a space, "purifica tion"; print typo kept (as 70:3 "bright ness")
73:5|and purification and|and purifica tion and
# n226 + Google g225: printed with no space, "life.The"; print typo kept
76:3|in life. The wild|in life.The wild
# final 3: chapters 82-105
# n246: page shows colon "said :—"
84:1|Brahma said;—|Brahma said:—
# n247: "Brahma-/tirthakam" broken at line end; the book prints Brahma-tirtham with a hyphen mid-line (81, 83:9, 84:4)
84:4|Brahmatirthakam|Brahma-tirthakam
# n254: stray speck after "forest" at line end, not a quote
86:1|strip of forest' which|strip of forest which
# n256: "Vala-/bhadra" broken at line end; 86:4 prints Valabhadra mid-line
86:3|Vala-bhadra|Valabhadra
# n260: comma after Lekhas at line end (zoomed)
87:6|the Lekhas and|the Lekhas, and
# n270: "the lord of the celestials" lower-case c
89:7|lord of the Celestials|lord of the celestials
# n277: Google scan shows "etc.," (stop worn on Cornell)
91:1|Svayambhuvas, etc, observe|Svayambhuvas, etc., observe
# n279: "Said the god Hari" lower-case g
92:2|Said the God Hari|Said the god Hari
# n281: both Cornell and Google g280 print a stop after Shatatapa (print slip, kept like "Vrihaspati. Goutama")
93:3|Shatatapa, Parashara|Shatatapa. Parashara
# n307 (and g306): no comma after "after" (zoomed both scans)
99:5|Then after, having|Then after having
# n310: no comma after "erudition", only a speck (zoomed); Google OCR also reads "erudition and"
99:12|erudition, and sovereignity|erudition and sovereignity
# n322: comma after "ass" (zoomed)
105:8|or an ass or a goat|or an ass, or a goat
# n324: "stand-/in water", a syllable lost at a line break: written "standing", as 205:1 "constipation" (lead)
105:9|stand-in water|standing water
# n324: "The sin of / defiling" (word "of" at line end dropped)
105:9|The sin defiling|The sin of defiling
# final 4: chapters 106-138
# leaves n326-n328 read: no rows
# leaves n329-n336 read: no rows
# n337 (zoomed): wrong ligatures printed: "fiow" (fi for fl) and "flght" (fl ligature, no i)
108:2|semen flow in|semen fiow in
108:2|the fight of time|the flght of time
# leaves n338-n359 read: no rows
# n360 (zoomed): lower-case "with"
114:1|place With your|place with your
# leaves n361-n370 read: no rows
# leaves n371-n376 read: no rows
# n377: "tooth-brushes" printed with the hyphen mid-line (both places)
117:1|tree as toothbrushes.|tree as tooth-brushes.
117:1|and toothbrushes of Karavira|and tooth-brushes of Karavira
# leaves n378-n379 read: no rows
# leaf n380 read: no rows
# leaf n381 read: no rows
# leaf n382 read: no rows
# leaf n383 read: no rows
# n384 and g383 both print a stray bracket "each] day" (a print typo; drop this row if stray type marks are not kept)
123:1|single meal each day|single meal each] day
# leaf n385 read: no rows
# leaf n386 read: no rows
# leaf n387 read: no rows
# leaf n388 read: no rows
# leaf n389 read: no rows
# leaf n390 read: no rows
# leaf n391 read: no rows
# n392 and g391 both print a stop after "world" (lower-case "immensely" follows)
127:2|the whole world, immensely|the whole world. immensely
# leaf n393 read: no rows
# leaf n394 read: no rows
# leaf n395 read: no rows
# leaf n396 read: no rows (a bracket-like mark in the right margin after 'formally' is left out)
# leaf n397 read: no rows
# leaf n398 read: no rows (speck after 'longevity' is not in g397)
# n399 / g398: no comma after "worshipped"
130:1|worshipped, under the auspices|worshipped under the auspices
# leaf n400 read: no rows
# leaf n401 read: no rows
# leaf n402 read: no rows
# leaf n403 read: no rows
# leaf n404 read: no rows
# leaf n405 read: no rows
# leaf n406 read: no rows
# leaf n407 read: no rows
# leaf n408 read: no rows
# leaf n409 read: no rows
# n410 and g409 both print "BARHMA said" and "phase ot the moon" (print typos kept)
135:4|Brahma said:—For|Barhma said:—For
135:4|eleventh phase of the moon|eleventh phase ot the moon
# leaf n411: n411 and g410 print lower-case "moon's"
137:1|the Moon's increase|the moon's increase
# n411 and g410 (both OCRs too) print "said ;—" with a semicolon; kept as a print typo (drop if the speaker-label convention wins)
137:1|Brahma said:—The god|Brahma said;—The god
# leaf n412: word broken "Offer/ings" at line end with no hyphen; space missing after the closing quote
137:1|Offer ings of|Offerings of
137:1|Damodara,"are|Damodara," are
# leaf n413 read: no rows
# n414 and g413 both print "wasVatsapriti" with no space (print typo kept)
138:1|was Vatsapriti|wasVatsapriti
# leaf n415 read: no rows
# leaf n416 read: no rows
# leaf n417: "Padma-/varna" is a line-end break (printed "Padmavarna" mid-line just before)
138:4|Padma-varna|Padmavarna
# n417 and g416: no stop printed after the line-end "Upaguru"
138:4|Upaguru. Upaguru|Upaguru Upaguru
# leaves n417 (rows above) and n418 top band (end of ch.138) read: no further rows
# final 5: chapters 139-162
# n419: comma after Turvusu (specks at margin)
139:4|Turvusu;|Turvusu,
# n420: Deva-/mata line-end hyphen; printed Devamata next line
139:5|Deva-mata|Devamata
# n422 + g421: comma after Subhadra
139:10|wife Subhadra a son|wife Subhadra, a son
# n428 + g427: comma after Shuchi
141:4|Shuchi;|Shuchi,
# n434 + g433 both show a hyphen: magic-guise
143:2|magic guise|magic-guise
# n438 + g431: comma after Shankara
144:2|God Shankara when|God Shankara, when
# n440: comma after "and"
145:3|Yudhishthira, and through|Yudhishthira, and, through
# n445 + g444: comma after labour
146:2|labour;|labour,
# n453: OCR S for long a
147:8|deranged VSyu|deranged Vayu
# n454 + g453: comma after abatement
147:8|abatement the small|abatement, the small
# n465 + g464: comma after forehead (worn, reads as semicolon on Cornell)
150:3|the forehead and the|the forehead, and the
# n474 + g473: comma after patient
154:1|the patient; though|the patient, though
# n477 + g476: printed without a space, "Vatajatype"
155:4|In the Vataja type of Madatyayam the complexion|In the Vatajatype of Madatyayam the complexion
# n482 + g481: stop after flowers (lower-case while follows)
156:6|Kadamva flowers, while|Kadamva flowers. while
# n482 + g481 + all OCRs: printed run together "afleshy"
156:6|emit a fleshy smell|emit afleshy smell
# n483 zoomed: printed "otber" (b, not h); print typo kept
156:6|hosts of other distempers|hosts of otber distempers
# n492: comma after "and"
158:6|a constant, and sometimes|a constant, and, sometimes
# n505 + g504: comma after Gulma
160:14|and the Gulma generated|and the Gulma, generated
# n507 + G D R2: printed "fcod" (print typo kept)
161:2|non-relish for food, which|non-relish for fcod, which
# final 6: chapters 163-189
# g517 (page 497): "limbs),and" printed with no space
163:3|limbs), and|limbs),and
# g523 (page 503): "disqualifyinghim" printed with no space
164:6|disqualifying him|disqualifyinghim
# n519 (page 508): "the patient suffers"
166:5|patient suffer from|patient suffers from
# n520 (page 509): "outcome oi a blow" (Cornell and Google both show oi), "on tne teeth", "bending ot the body"
166:6|outcome of a|outcome oi a
166:7|on the teeth|on tne teeth
166:7|bending of the|bending ot the
# n524: "pre-/existing" at line end; the book prints "pre-existing" mid-line (n586, n602)
167:1|preexisting|pre-existing
# n525 (page 514): "(morbific principles of Vayu" (D R2 have "of")
167:4|principles Vayu,|principles of Vayu,
# n539 (page 528): "known asRakta-Pratis'yaya" printed with no space
170:3|known as Rakta|known asRakta
# n540 (page 529): "the diseases of the eyes."
171:1|diseases of the eye.|diseases of the eyes.
# n547 / g556 (page 536): "Puyasrava" and "Sleshma-Srava" printed without apostrophes (accent marks only)
171:6|P'uyasrava|Puyasrava
171:6|S'leshma-Srava|Sleshma-Srava
# n550: "night-/fall" at line end; same page prints "night-fall" mid-line
172:1|after nightfall, and|after night-fall, and
# n553 / g562 (page 542): both scans print "should, be regarded"
173:3|foregoing types of Yoni-roga should be|foregoing types of Yoni-roga should, be
# n559: "eye-/lids" at line end; same page prints "eye-lids" mid-line
176:1|opening its eyelids|opening its eye-lids
# n562: "flesh-/like" at line end; the book prints "flesh-like" mid-line elsewhere (kept as is); "incurablity" printed
# n564 (page 553): new paragraph (indented) at "Impotency and loss"
177:3|SPLIT|Impotency and loss
# n564 (page 553): the page prints "ar e called" with a full space (all four OCRs read "ar e")
177:3|body, are called S|body, ar e called S
# n583 (page 572): "cold and firm to the touch" (no comma)
183:1|cold and firm, to the|cold and firm to the
# n583: "Gala-/ganda" at line end; the book prints "Galaganda" mid-line (n582)
183:1|form of Gala-ganda.|form of Galaganda.
# n593: "night-/fall" at line end; the book prints "night-fall" mid-line (172:1, n550)
186:2|at nightfall (evening)|at night-fall (evening)
# n595 / g604 (page 584): both scans print "amclioration"
186:6|marked amelioration|marked amclioration
# final 7: chapters 190-224
# n608: worn comma, G shows comma
192:1|is digestant. appetising|is digestant, appetising
# n612: lowercase c mid-line
192:4|anti-Choleric and phlegmagougic|anti-choleric and phlegmagougic
# n613: stop after Vayu (G too)
192:4|deranged Vayu, Talam|deranged Vayu. Talam
# n615: no hyphen (speck); G "Sesame oil"
192:4|Sesame-oil is tonic|Sesame oil is tonic
# n619: comma after Vasa (G OCR V4si, too)
193:3|juice of Vasa taken|juice of Vasa, taken
# n620: commas (G too)
193:3|arrests vomiting. Triphala taken|arrests vomiting, Triphala taken
193:3|cutaneous affections heat in the body|cutaneous affections, heat in the body
# n622: page prints "concretion s The" (space inside word, no stop); Google lacks this leaf
193:4|urinary concretions The|urinary concretion s The
# n625: G "black pepper" no hyphen (Cornell speck)
194:1|realgar and black-pepper|realgar and black pepper
# n625: print typo "eow's", both scans
194:1|with cow's urine cures Ring-worm|with eow's urine cures Ring-worm
# n629: stop after paren, G clear
194:1|of Cephalagia);|of Cephalagia).
# line-end compounds: book prints X-roots / X-bark with hyphen mid-line (Eranda-roots n629, Shirisha-roots, Druma-bark, Bamboo-bark)
194:1|or Phalinibark|or Phalini-bark
194:1|Shatanga, Erandaroots|Shatanga, Eranda-roots
195:1|juice of Ankotaroots|juice of Ankota-roots
# n638: stray stop printed "Kantakari. and" (both scans, both OCRs)
197:1|of Kantakari and the same|of Kantakari. and the same
# n640: em dash, no space
198:1|said:— Thus|said:—Thus
# n640: stop (G too); line-end Dhanya-/kam
198:2|febrifuge remedy, O Shankara|febrifuge remedy. O Shankara
198:2|Dhanya-kam|Dhanyakam
# n643: print typo "Kanjlkam" (tall l, both scans; G OCR Kinjlkam)
200:1|pasted with Kanjikam and thickly|pasted with Kanjlkam and thickly
# n648: no commas (G clean; Cornell specks)
200:1|and united, by the first|and united by the first
200:1|are healed, by applying|are healed by applying
# n659: print drops "-tion": line ends "constipa-", next line "of the bowels" (both scans). Print typo kept
# kept "constipation" (a syllable lost at a line break, by the lead): 205:1|constipation of the bowels, as well|constipa of the bowels, as well
# n659: hyphen printed (G clear)
205:1|case of scorpion bite|case of scorpion-bite
# n661: close paren (worn), not bracket
206:1|paralysing goddess],|paralysing goddess),
# n661: stop printed after Kushtham (both scans)
206:1|salt, Kushtham, Karkatam|salt, Kushtham. Karkatam
# n664: line-end Fire-/flies; same line prints "fire-flies" with hyphen
207:2|fire-flies. Fireflies and|fire-flies. Fire-flies and
# n666: no comma after forehead (G clean)
208:2|put on his forehead, by a man enables him to fascinate|put on his forehead by a man enables him to fascinate
# n666: doubled comma printed (Cornell ",,"; G ".,")
208:2|Haritaki, Chandanam|Haritaki,, Chandanam
# n669: line-end hic-/cough; book prints "hic-cough" mid-line (n656, n663)
209:1|salt relieves hiccough|salt relieves hic-cough
# n676: line-end ring-/worm; book prints "ring-worms" mid-line (n675)
213:1|Pama and ringworm|Pama and ring-worm
# n683: comma (G clear; Cornell speck above)
217:1|with Hingu; Tumvura|with Hingu, Tumvura
# n691: semicolon (G shows ";", Cornell faint upper dot)
220:1|Bhagavan, I meditate|Bhagavan; I meditate
# n694: missing space printed "phalangesof" (both scans)
222:1|the phalanges of fingers|the phalangesof fingers
# n694: no comma after "by" (G clean; Cornell speck)
222:1|and followed by, "Namas."|and followed by "Namas."
# n698: turned letter printed "uuiversal" (both scans)
222:5|fire of universal dissolution|fire of uuiversal dissolution
# final 8: chapters 225-248
# n703
225:1|through the nostril is called Varuna|through the nostril, is called Varuna
# n709: line-end Atma-/gupta; ch196 prints Atmagupta
227:1|Atma-gupta|Atmagupta
# n716: comma after Saireyakah (Cornell and g725)
227:3|Saireyakah (Balaria|Saireyakah, (Balaria
# n721
228:4|Sam&sas|Samasas
# n723: (Smriti): colon (Cornell and g732, capital Even follows)
229:1|(Smriti);|(Smriti):
# n727: comma after crown (Cornell and g736)
229:4|on one's crown at the time|on one's crown, at the time
# n731: etc., printed
229:6|Puranas, etc, acquires|Puranas, etc., acquires
# n731: comma after black (Cornell and g740)
229:7|brown, and black which|brown, and black, which
# n735: no comma after per-/form (Cornell and g744)
229:11|as well as perform, the rite|as well as perform the rite
# n739: Cornell and g748
230:1|Those who are devoted|Those, who are devoted
230:1|to a man or removes|to a man; or removes
230:1|fated to obtain; hence|fated to obtain hence
# n742: a letter (damaged a) stands between t and s in both scans
231:1|Krichchha Vrats,|Krichchha Vratas,
# n742: comma after S'udra (Cornell and g751)
231:1|a S'udra under the circumstances, shall respectively|a S'udra, under the circumstances, shall respectively
# n743: house-holders printed with mid-line hyphen; comma after himself (Cornell and g752)
231:2|order of householders|order of house-holders
231:2|as himself or by a dog|as himself, or by a dog
# n748: print typo buttter (Cornell and g757)
231:6|clarified butter, honey|clarified buttter, honey
# n748: lower-case vessel printed
231:6|Vessel of a man|vessel of a man
# n748: stray ) printed after first (Cornell and g757)
231:6|on the first three days|on the first) three days
# n750: dulness, no apostrophe
232:1|dul'ness|dulness
# n752 (speckled leaf): g761 shows no comma after gods or after Kaliyuga
232:2|of the gods, and Atithis|of the gods and Atithis
232:2|of Kaliyuga, is the fact|of Kaliyuga is the fact
# n753: a mark after Kalpa in Cornell and g762 (worn comma)
233:1|each Kalpa will follow|each Kalpa, will follow
# n763: works) (Cornell and g772)
236:1|theological work)|theological works)
# n764 (Google scan lacks this page): comma after order; a damaged a between such and faith
236:2|social order or misbehaves|social order, or misbehaves
236:2|such faith is|such a faith is
# n778: lower-case whom printed
242:3|Whom the mind|whom the mind
# n779: stop after self (Google g788 reads self. ; Cornell mark is a stop with a speck)
242:3|liberated self; The|liberated self. The
# n781: g790 shows commas (Cornell worn)
243:2|conquered Death; nothing|conquered Death, nothing
243:2|recites this hymn thrice|recites this hymn, thrice
# n785: g792 shows no comma after remembrances or obtain
244:5|remembrances, of|remembrances of
244:5|to obtain, in this life|to obtain in this life
# n787: a stop is printed after Yoga, then lower-case let (Cornell and g794)
245:1|tree of Yoga, let|tree of Yoga. let
# lead: third sample (seed 3412) defects, fixed on the page images
# n103 / g104: lower-case "head"
34:3|the Head (Shirase|the head (Shirase
# n543 / g552: worn comma at the line end (Google OCR reads a comma)
171:3|nose-less ear-less|nose-less, ear-less
# n739 / g748: printed stop after "Japas"
230:1|Japas, Pujas|Japas. Pujas
# n132: a speck (g133 clean)
46:2|the one. beginning|the one beginning
# n750 / g759: comma after "Garudam"
232:1|Garudam and Brahmandam|Garudam, and Brahmandam
# review rulings: stray or missing spaces and stray marks are typesetting, not spelling: closed up or spaced as meant
177:3|ar e called|are called
76:3|life.The|life. The
2:4|Vipras,what|Vipras, what
70:3|bright ness|brightness
73:5|purifica tion|purification
138:1|wasVatsapriti|was Vatsapriti
155:4|Vatajatype|Vataja type
156:6|afleshy|a fleshy
163:3|limbs),and|limbs), and
164:4|theskin|the skin
164:6|disqualifyinghim|disqualifying him
168:4|actionof|action of
170:3|asRakta|as Rakta
185:2|a re actionary|a reactionary
193:4|concretion s The|concretions The
222:1|phalangesof|phalanges of
123:1|each] day|each day
# speaker label: colon as everywhere else (the print has a semicolon here)
137:1|Brahma said;—|Brahma said:—
# n401: a low speck between the words, not a hyphen
130:2|his-desires|his desires
# checked, unchanged: 107:2 'forbidden woman," is printed so (n331); 26:4 "Haim, Im" has a comma (g88 clean; the n87 mark is a speck)
`;
// END GARUDA_FINAL

function garudaHand(chapter: number, verses: Verse[]) {
  hand(chapter, verses, GARUDA_HAND);
}

/**
 * A table of rows in the HAND format, plus "c:v|SPLIT|phrase" (a paragraph the OCR ran into the one before: a new
 * verse starts at the phrase). Every row of one table names verses as numbered before the table is applied.
 */
function garudaRows(chapter: number, verses: Verse[], table: string) {
  const rows = table.split("\n").filter((r) => r.startsWith(`${chapter}:`));
  // The splits are made after the other rows (whose old text may run across the split), in the verse that holds the
  // phrase then: hand() keeps the verses it does not empty, in order, as the new list.
  const old = [...verses];
  const splits = rows.filter((x) => x.split("|")[1] === "SPLIT").map((r) => ({ r, verse: verses.find((x) => x.v === r.split("|")[0].split(":")[1]) }));
  hand(chapter, verses, rows.filter((x) => x.split("|")[1] !== "SPLIT").join("\n"));
  const kept = old.filter((x) => x.t);
  for (const { r, verse } of splits) {
    const phrase = r.split("|")[2];
    let at = verse ? old.indexOf(verse) : -1;
    while (at > 0 && !old[at].t) at--; // joined to the verse before it
    const i = at >= 0 ? kept.indexOf(old[at]) : -1;
    if (i < 0 || verses[i].t.split(phrase).length !== 2) console.log(`  hand correction did not apply: ${r}`);
    else verses[i].t = verses[i].t.replace(phrase, () => `\u0002${phrase}`);
  }
  const parts = verses.flatMap((x) => x.t.split("\u0002").map((t) => t.trim()).filter(Boolean));
  verses.splice(0, verses.length, ...parts.map((t, i) => ({ v: String(i + 1), t })));
}

// ─────────────────────────────────────────── Garuda (M. N. Dutt, 1908) ───────────────────────────────────────────

/**
 * Where each of the 248 chapters begins, "leaf:y" in the Cornell scan's page numbering. Nearly all are the printed
 * "CHAPTER n." lines as the OCR read them; set by hand: 39 (the book prints no heading: leaf 114 at the question that
 * opens it), 81 and 229 (headings read badly), 163-165 (in the pages taken from the second scan, "g" leaves).
 * Checked (Dec 2026) against the book's contents list (248 chapters, with start pages; leaf = page + 21 up to page 494,
 * page + 11 from page 505) and both scans' headings: 220 headings read as their number; the rest are OCR misreadings or
 * the printer's own misnumberings, which the Google scan prints the same way (40 "LX", 44 "LXIV", 114 "CIV", 117 "CVII",
 * 132 "CXXIII", 141 "CLXI", 145 "CLV"; 239 and 240 both "CCXL"); 39 has no printed heading and 229's is on the page
 * image (n723) but not in the OCR.
 */
const GARUDA_HEADS = `22:1002 25:1360 30:887 31:994 35:298 37:1439 42:587 44:918 45:1591 47:335 47:1682 51:1219 54:1147 55:1677 57:532 68:1344 70:1730 72:233 74:238 77:814 79:997 80:761 81:1097 84:1502 85:1668 86:1128 87:1894 88:1217 89:1772 90:1792 93:1241 98:236 102:630 103:1413 108:285 108:1848 110:718 111:665 114:1100 116:1816 120:206 120:1705 123:216 126:1814 128:992 131:1534 134:305 138:1693 147:730 151:928 158:917 161:567 163:1300 165:300 166:943 168:310 169:1488 170:1104 173:300 178:290 180:292 181:1683 183:1377 185:610 186:899 196:561 198:314 201:1825 207:1515 212:1521 216:1099 219:1052 221:1089 223:1228 224:601 225:1460 227:242 228:324 228:1653 229:753 230:400 233:1680 236:1211 246:280 251:1344 254:625 258:1774 264:1258 267:1476 276:826 277:320 279:343 281:1006 283:871 287:1020 292:1286 301:1488 302:1915 305:628 311:318 313:279 315:301 316:293 316:1834 317:1709 326:1521 330:1277 336:1172 339:1006 345:1023 349:310 352:339 354:911 360:1116 367:738 375:619 376:1206 378:1325 379:889 380:923 382:287 383:777 384:901 386:1046 388:1906 389:1347 391:314 393:1217 396:253 399:1542 401:657 404:277 406:1659 408:1424 409:1007 410:1192 411:1604 413:1692 418:663 424:259 427:599 429:1284 432:636 437:1693 439:659 443:1441 447:305 458:1348 460:1653 463:618 465:1171 466:1937 470:1178 472:307 475:478 479:1066 485:1533 489:295 493:1528 498:1614 506:1474 512:520 g516:655 g519:1519 g524:3538 517:1498 523:1255 526:995 533:1491 536:1104 540:315 549:1560 551:1704 555:643 557:717 558:1550 561:1272 565:1120 568:1657 572:696 574:290 581:319 582:1408 586:1646 590:289 592:1445 596:906 597:309 599:1531 603:884 604:939 606:620 617:1353 624:557 630:688 634:1732 638:523 640:713 641:1881 643:671 650:1712 654:282 655:569 656:1004 657:1280 660:342 662:557 665:1507 669:295 670:1299 672:273 673:1000 675:374 677:1715 679:1750 682:311 682:1840 686:990 688:276 691:269 692:285 693:1518 698:1156 700:502 703:1054 704:1381 709:301 717:337 723:491 738:1460 741:255 749:1130 753:520 754:1312 757:1553 762:1094 766:1089 768:280 769:264 772:664 774:709 776:1672 780:771 781:1796 786:1475 791:1544 793:590 794:674`.split(" ");

/**
 * The Cornell copy lacks printed pages 495-504 (its leaf 515 is page 494, leaf 516 is page 505). Those ten pages are
 * taken from the Google scan's leaves 515-524, whose page images are twice the size. The Google copy lacks page 501 too
 * (its leaf 521 is a second page 507): GARUDA_READ replaces verse 164:4 with page 501 as printed in the DLI scan
 * in.ernet.dli.2015.280084 (its leaf n516, read on the page image) and drops the repeated page (164:5-6).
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
    if (!process.env.GP_NO_VOTE) garudaRows(i + 1, verses, GARUDA_VOTE);
    if (!process.env.GP_NO_VOTE && !process.env.GP_NO_READ) garudaRows(i + 1, verses, GARUDA_READ);
    if (!process.env.GP_NO_VOTE && !process.env.GP_NO_READ && !process.env.GP_NO_CHECK) garudaRows(i + 1, verses, GARUDA_CHECK);
    if (!process.env.GP_NO_VOTE && !process.env.GP_NO_READ && !process.env.GP_NO_CHECK && !process.env.GP_NO_SWEEP) garudaRows(i + 1, verses, GARUDA_SWEEP);
    if (!process.env.GP_NO_VOTE && !process.env.GP_NO_READ && !process.env.GP_NO_CHECK && !process.env.GP_NO_SWEEP && !process.env.GP_NO_FINAL) garudaRows(i + 1, verses, GARUDA_FINAL);
    if (!verses.length) console.log(`  chapter ${i + 1}: no text`);
    await writeChapter("garuda-purana", "dutt-gp", "gp", i + 1, verses);
    total += verses.length;
  }
  console.log(`garuda-purana/dutt-gp: ${chapters.length} chapters, ${total} verses, ${tally.crossed} words taken from a second scan`);
}

// ─────────────────────────────────────────── Matsya (a Taluqdar of Oudh, 1916-17) ───────────────────────────────────────────

/**
 * "The Matsya Puranam", translated by a Taluqdar of Oudh (The Sacred Books of the Hindus, vol. XVII, ed. B. D. Basu;
 * Allahabad: Panini Office, part I 1916, part II 1917). Each part is read from one scan's _djvu.xml (word positions,
 * so that running heads, page numbers, the translator's notes in smaller type and footnotes can be told from the
 * text): part I from the Google scan of the 1916 printing, part II from the india.history.resource scan of the 1917
 * printing. Pages are scan page numbers (from 0); chapters run 1-291 in the book's own order (its contents list ends at
 * 291, though part II's title page says 129-292; several printed headings and closing lines misnumber the chapter).
 * Left out: the front matter, the "Note.—" and "N.B.—" glosses and footnotes, the appendices and the contents list,
 * and the sloka numbers that close each paragraph ("—11-25."). Accents are dropped (Sûta, Śiva, Riṣis → Suta, Siva,
 * Risis). Corrections are rows in scripts/import-puranas-matsya.txt (format as garudaRows; each table's rows name
 * verses as numbered before that table), applied in order: VOTE (this scan's reading outvoted, word by word, by the
 * other OCRs of the same type: DLI 135360, 142294, 274264, 45856 and 461403 for part I; DLI 283501, 274261, 45858,
 * 135382, 135360, 142294, dli.csl.6246 and the AMS Press 1974 photographic reprint for part II), READ (every page read
 * against the page images by proofreaders in bands R01-R17, each page logged "# I 23" / "# II 140"), then FINAL and
 * CHECK (fixes after the reading and from the sample checks). MT_NO_TABLES=1 writes the text before the rows,
 * MT_UPTO=<table> stops after that table, MT_LOG=<file> writes the parser's log and each paragraph's scan pages.
 * The tables live in their own file because they are long (about 10,000 rows) and were written by script.
 */
const MATSYA_PARTS = [
  { id: "sacredbooksofthehindusvol17matsyapuranapart11916_202002", file: "Sacred Books of the Hindus Vol 17 - Matsyapurana part 1, 1916", first: 18, last: 381, chapter: 1, indent: 100 },
  { id: "india.history.resource.118363", file: "118363", first: 12, last: 383, chapter: 129, indent: 60 },
] as const;

async function matsyaScan(id: string, file: string, ext: "xml" | "txt") {
  const local = path.join(ROOT, "data", "raw", "matsya", `${id}_djvu.${ext}`);
  if (!(await access(local).then(() => true, () => false))) {
    const res = await fetch(`https://archive.org/download/${id}/${encodeURIComponent(file)}_djvu.${ext}`);
    if (!res.ok) throw new Error(`download ${id} ${ext}: ${res.status}`);
    await mkdir(path.dirname(local), { recursive: true });
    await writeFile(local, Buffer.from(await res.arrayBuffer()));
  }
  return readFile(local, "utf8");
}

type MLine = { l: number; top: number; h: number; t: string };
/** The scan's pages: each line's left edge, top, letter height (median of its words of 3+ letters) and text. */
function matsyaPages(xml: string) {
  return xml.split("<OBJECT ").slice(1).map((o) => {
    const tag = o.slice(0, o.indexOf(">"));
    const lines = [...o.matchAll(/<LINE>([\s\S]*?)<\/LINE>/g)].flatMap((m): MLine[] => {
      const ws = [...m[1].matchAll(/<WORD coords="(\d+),(\d+),(\d+),(\d+)[^"]*"[^>]*>([^<]*)<\/WORD>/g)]
        .map((w) => ({ l: Number(w[1]), b: Number(w[2]), t: Number(w[4]), s: decode(w[5]).trim() }))
        .filter((w) => w.s);
      if (!ws.length) return [];
      const hs = ws.filter((w) => /[a-zA-Z]{3}/.test(w.s)).map((w) => w.b - w.t).sort((a, b) => a - b);
      const top = Math.min(...ws.map((w) => w.t));
      return [{ l: Math.min(...ws.map((w) => w.l)), top, h: hs.length ? hs[hs.length >> 1] : Math.max(...ws.map((w) => w.b)) - top, t: ws.map((w) => w.s).join(" ") }];
    });
    return { h: Number(/height="(\d+)"/.exec(tag)?.[1] ?? 0), lines };
  });
}

/** A chapter heading ("CHAPTER CXXIX.", centred), however the OCR read the word. */
const MT_HEAD = /^(?:\S{1,2}\s)?[\W_]{0,3}(?:[COG](?:H|I|II)[A-Z&]{0,2}P[TfI1][EKB]\S?|CHAPTER\w?)(?=\s)/i;
/** A chapter's closing line ("Here ends the one hundred and ..."), however the OCR read the first words. */
const MT_END = /^\W{0,4}(?:\S{1,2}\s)?(?:[HT][a-z]{1,4}|[Hh]?[a-z]{0,2}re)[\s-]+(?:end\w?|ench|euls|eads|onds|cnds)\s+(?:the|th)\b|^\W{0,3}Here[\s-]+ends?\b/;
/** A translator's note: "Note.—", "N.B.—" (in smaller type, to the next full-size paragraph). */
const MT_NOTE = /^\W{0,2}(N\s?\.?\s?B\s?\.?|[NJH]ote[sd]?|Nate|Noto|Nolo|NOTE|Compare)\s?[.,:;*]?\s*[—–-]/;

type MPara = { lines: string[]; sizes: number[]; page: number; to: number; end: boolean; note: boolean };
/**
 * One part's chapters → paragraphs (lines), without heads, page numbers, notes and ornaments. A paragraph starts at an
 * indented line; one set in the smaller type (its lines' mean letter height under 0.9 of the body type's), or
 * opening "Note.—"/"N.B.—"/"Compare.—" or a footnote mark, is a note. A full-size line at the top of a page that runs
 * on after a note (the text continued over a page whose foot held a note) goes back to the paragraph before the note.
 */
function matsyaParse(xml: string, part: (typeof MATSYA_PARTS)[number], log: string[]) {
  const all = matsyaPages(xml);
  const chapters: { page: number; paras: MPara[] }[] = [];
  // the body type's letter height over the whole part (a page of notes would mislead a page's own measure)
  const body = median(all.slice(part.first, part.last + 1).flatMap((pg) => pg.lines.filter((l) => l.t.split(" ").length > 4).map((l) => l.h)));
  for (let p = part.first; p <= part.last; p++) {
    const pg = all[p];
    let ls = pg.lines.filter((l) => !/Digitized by|^\W*(Google|LjOOQie|Tue Env|THE END)\W*$|^\W*$/.test(l.t));
    if (!ls.length) continue;
    // the running head (and the page number beside it) in the top band; a page number or signature at the foot
    ls = ls.filter((l) => !(l.top < pg.h * 0.095 && (/\d/.test(l.t) || /MATSYA|PURAN|CHAPTER|MAT|^\W*\w{0,4}\W*$/i.test(l.t) || MT_HEAD.test(l.t))));
    while (ls.length && ls[ls.length - 1].top > pg.h * 0.88 && /^[\W\dIlOo]{0,8}$/.test(ls[ls.length - 1].t.replace(/\s/g, ""))) ls = ls.slice(0, -1);
    const margin = ls.map((l) => l.l).sort((a, b) => a - b)[Math.floor(ls.length * 0.3)] ?? 0;
    for (const l of ls) {
      const s = l.t;
      const indented = l.l - margin > part.indent;
      if (MT_HEAD.test(s) && l.l - margin > part.indent * 3 && s.length < 30) {
        chapters.push({ page: p, paras: [] });
        continue;
      }
      if (!chapters.length) continue;
      const paras = chapters[chapters.length - 1].paras;
      // ornaments, Devanagari read as Latin letters (set larger), lines with no word
      // (a line of sloka numbers alone, "—54-55.", closes its paragraph)
      if (!/[A-Za-z]{2}/.test(s) || l.h > body * 1.4) {
        if (/\d/.test(s) && !/[A-Za-z]{2}/.test(s) && paras.length && !paras[paras.length - 1].end) {
          paras[paras.length - 1].lines.push(s);
          paras[paras.length - 1].to = p;
        }
        else log.push(`${p} junk: ${s}`);
        continue;
      }
      const size = l.h / body;
      const last = paras[paras.length - 1];
      if (MT_END.test(s)) { paras.push({ lines: [s], sizes: [size], page: p, to: p, end: true, note: false }); continue; }
      if (last?.end && !MT_NOTE.test(s)) {
        // the closing line runs to its stop; what follows it before the next heading is a note
        if (/[.]\W{0,2}$/.test(last.lines[last.lines.length - 1])) log.push(`${p} after end: ${s}`);
        else { last.lines.push(s); last.sizes.push(size); last.to = p; }
        continue;
      }
      const mark = MT_NOTE.test(s) || (size < 0.86 && /^[*•†‡]/.test(s));
      if (!last || indented || mark) { paras.push({ lines: [s], sizes: [size], page: p, to: p, end: false, note: mark }); continue; }
      const into = last.note && last.page !== p && size >= 0.86 ? [...paras].reverse().find((x) => !x.note && !x.end) : last;
      if (into && into !== last) log.push(`${p} after a note, back to the text: ${s}`);
      (into ?? last).lines.push(s);
      (into ?? last).sizes.push(size);
      (into ?? last).to = p;
    }
  }
  // A paragraph in the smaller type is a note when it continues a note (the glosses under a "Note.—"); after a
  // paragraph of the text it is the text itself, set small (the lists of mantras, chapters 54-55).
  for (const c of chapters) {
    let prevNote = false;
    c.paras = c.paras.filter((x) => {
      const small = !x.end && x.sizes.reduce((a, b) => a + b, 0) / x.sizes.length < 0.9;
      // (in small type, "Note" however misread: A'ote, Kote, Nors, NotE, [Note.; or a gloss "X.—" / "X=")
      const marked = /^\W{0,3}(?:A['’]ot[ea]|[JiN][VS]ote|flote|[KANn]ote|Nora\s?s|NOW|NoT[sE]|Not[rE]|No[rt][se]|A\sT\sot|N\.\s?B)\b|^\W{0,2}[A-Z]\w*\s?=/.test(x.lines[0]);
      const note = x.note || (small && (prevNote || marked));
      prevNote = note;
      if (note) log.push(`${x.page} note: ${x.lines.join(" / ")}`);
      else if (small) log.push(`${x.page} small type kept: ${x.lines.join(" / ")}`);
      return !note;
    });
  }
  return chapters;
}

/** The OCR's readings of the accented letters and its usual slips, word by word, then the accents dropped. */
function matsyaGlyphs(s: string) {
  return s
    .replace(/‘‘|``/g, "“")
    .replace(/’’/g, "”")
    .replace(/[éáàäã]/g, "a") // â read with another accent
    .replace(/[úùü]/g, "u")
    .replace(/[íìï]/g, "i")
    .replace(/(?<=[A-Za-z])[&4](?=[a-z]|(?![A-Za-z0-9]))/g, "a") // Brahm&, Narmad4
    .replace(/(?<![A-Za-z])[&£$](?=[a-z])/g, "S") // &iva, $iva
    .replace(/(?<=[A-Za-z])[$§£?^](?=[a-z])|§/g, "s") // Ri$is, Vi§nu, Dak?a, K^atriya
    .replace(/(?<![A-Za-z])\^(?=[a-z])/g, "S") // ^ukra
    .replace(/(?<=[a-z])q(?!u)/g, "s") // Aqtaka (ṣ)
    .replace(/(?<=[a-z])A(?=[a-z]|(?![A-Za-z]))/g, "a") // BrAhmana
    .replace(/(?<=[a-z])Q(?=[a-z])/g, "n") // BrahmaQa (ṇ)
    .replace(/(?<=[a-z])S(?=[a-z]|(?![A-Za-z0-9]))/g, "a") // BrahmS, BalShaka (â)
    .replace(/(^|[\s"“‘'(—-])0(?=[\s,!"”’']|$)(?![,.]\d)/g, "$1O")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

/**
 * A word that is no English word, as the OCR misreads accented letters and ligatures: "ft" for â after a consonant
 * (Nftrada) and "fi" for ñ/ṅ between a vowel and a consonant (Pafichasara, Afiga); and in small-letter words the
 * usual slips (fl for the fi ligature, rn/m, li/h, ii/u, tb/th, b/h) where that gives an English word.
 */
function matsyaWord(w: string, known: (w: string) => boolean) {
  if (known(w) || w.length < 3) return w;
  let v = w.replace(/(?<=[^aeiouAEIOU\W\d])ft/g, "a").replace(/(?<=[aeiou])fi(?=[bcdghjklmnpqrstvwxyz])/g, "n");
  if (v !== w || /^[A-Z]/.test(w)) return v; // (names are left to the vote and the proofreaders)
  for (const [re, to] of [[/fl/g, "fi"], [/rn/g, "m"], [/li/g, "h"], [/ii/g, "u"], [/tb/g, "th"], [/b/g, "h"], [/h/g, "b"]] as [RegExp, string][]) {
    // one place at a time
    for (const m of w.matchAll(re)) {
      v = w.slice(0, m.index) + to + w.slice(m.index! + m[0].length);
      if (known(v)) return v;
    }
  }
  return w;
}

/** The sloka numbers that close a paragraph ("—11-25.", as the OCR reads them: "—6-I11.", "— 0.", "-~3."). */
const MT_SLOKA = /\s*(?<![\dIlO])(?:[—–]+|--?|-~)\s*-?\s*\*?([\dIlOoSdi&|]{1,3}(?:\s*[-–~]\s*[\dIlOoSdi&|]{1,3})?)\s*[.,;:]?\s*$/;
/** The same, as the OCR garbles it: marks around the figures, the dash lost after a stop ("cry. 48.", "—12*14.", "—(2-3)."). */
const MT_SLOKA_LOOSE = /(?:\s*(?<![\dIlO])[—–\-~^*>:]+\s*|(?<=[.!?"'’”)])\s*)\(?([\dIlO?*]{1,3}(?:\s*[-–~*>\s]\s*[\dIlO]{1,3})?)\)?\s*[.,;:*\-]*\s*$/;
const matsyaSloka = (t: string) => {
  for (const re of [MT_SLOKA, MT_SLOKA_LOOSE]) {
    const m = re.exec(t);
    if (m && /\d/.test(m[1])) return t.slice(0, m.index).trimEnd();
  }
  // a dash and a short tail of figures with a letter or two misread among them ("—8rl6", "—LO1", "—4_5.")
  const m = /(?:[—–]|\s-|\s~)\s*([^\s—][^—]{0,11})$/.exec(t);
  if (m && /\d/.test(m[1]) && (m[1].match(/[A-Za-z]/g) ?? []).length <= 2 && !/[A-Za-z]{2}|°/.test(m[1])) return t.slice(0, m.index).trimEnd();
  return t;
};

/** Lines → one paragraph: a word broken at a line's end closed up as the book writes it unbroken. */
function matsyaJoin(lines: string[], closed: Set<string>, hyph: Set<string>, known: (w: string) => boolean) {
  let out = "";
  for (const l of lines) {
    const m = /([A-Za-z]+)[-¬]$/.exec(out);
    const n = /^([A-Za-z]+)/.exec(l);
    if (m && n) {
      const a = m[1], b = n[1], j = (a + b).toLowerCase();
      const keep = hyph.has(`${a}-${b}`.toLowerCase()) ? !closed.has(j) : closed.has(j) ? false : known(j) ? false : known(a) && known(b) && /^[a-z]/.test(b);
      out = keep ? out.replace(/¬$/, "-") + l : out.slice(0, -1) + l;
    } else out = out ? `${out} ${l}` : l;
  }
  return out;
}

/** A paragraph's text as printed, without the OCR's spacing: quotes closed up to their words, no space before a stop. */
function matsyaTidy(t: string) {
  return t
    .replace(/“\s+/g, "“")
    .replace(/\s+”/g, "”")
    .replace(/(^|[\s—(])‘\s+(?=[A-Z])/g, "$1‘")
    .replace(/(?<=[a-z.,!?])\s+’(?=[\s—.,;:!?]|$)/g, "’")
    .replace(/[“”„]/g, '"')
    .replace(/[‘’`]/g, "'")
    .replace(/ ([,.;:!?])(?=[\s"'—)\]]|$)/g, "$1")
    .replace(/\s*—\s*/g, "—")
    .replace(/ {2,}/g, " ")
    .trim();
}

/** The tables of corrections (scripts/import-puranas-matsya.txt): "@@ NAME" starts a table; rows as garudaRows. */
async function matsyaTables() {
  // (a missing file would write the uncorrected OCR: refuse instead)
  const text = await readFile(path.join(ROOT, "scripts", "import-puranas-matsya.txt"), "utf8");
  const tables: { name: string; rows: string }[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith("@@ ")) tables.push({ name: line.slice(3).trim(), rows: "" });
    else if (tables.length && /^\d+:\d+\|/.test(line)) tables[tables.length - 1].rows += line + "\n";
  }
  if (!tables.length) throw new Error("matsya: no tables in scripts/import-puranas-matsya.txt");
  return tables;
}

async function matsya() {
  const vocab = await loadVocab();
  const known = (w: string) => vocab.has(w.toLowerCase());
  const log: string[] = [];
  const parsed = [];
  for (const part of MATSYA_PARTS) {
    const chapters = matsyaParse(await matsyaScan(part.id, part.file, "xml"), part, log);
    console.log(`matsya part ${part.chapter === 1 ? "I" : "II"}: ${chapters.length} chapter headings`);
    parsed.push(...chapters);
  }
  if (parsed.length !== 291) throw new Error(`matsya: ${parsed.length} chapters placed, 291 expected`);
  // How the book writes a word where no line break falls in it: closed up, or with a hyphen.
  const closed = new Set<string>(), hyph = new Set<string>();
  for (const c of parsed) for (const p of c.paras) for (const l of p.lines) {
    for (const w of matsyaGlyphs(l).replace(/[A-Za-z]+[-¬]$/, "").match(/[A-Za-z]+(?:-[A-Za-z]+)*/g) ?? []) (w.includes("-") ? hyph : closed).add(w.toLowerCase());
  }
  const tables = process.env.MT_NO_TABLES ? [] : await matsyaTables();
  const upto = process.env.MT_UPTO ? tables.findIndex((t) => t.name === process.env.MT_UPTO) : tables.length - 1;
  if (upto < 0 && tables.length) throw new Error(`matsya: no table named ${process.env.MT_UPTO}`);
  await resetVersion("matsya-purana", "sbh-mtp");
  let total = 0, splits = 0;
  const where: string[] = [];
  for (const [i, c] of parsed.entries()) {
    const texts: string[] = [];
    for (const p of c.paras) {
      const t = matsyaTidy(matsyaJoin(p.lines.map(matsyaGlyphs), closed, hyph, known)).replace(/[A-Za-z]+/g, (w) => matsyaWord(w, known));
      // two paragraphs the OCR ran together: a sloka number followed by a new sentence
      const parts = t.split(/(?<=[.!?;,"'\])])\s*[—–]\s*\d{1,3}(?:\s*-\s*\d{1,3})?[.,]?\s+(?=["'A-Z(])/);
      splits += parts.length - 1;
      for (const x of parts) {
        const u = p.end ? x : matsyaSloka(x);
        if (!/[A-Za-z]{2}/.test(u)) continue;
        texts.push(u);
        where.push(`${i + 1}:${texts.length} ${i < 128 ? "I" : "II"} ${p.page}${p.to > p.page ? `-${p.to}` : ""}`);
      }
    }
    const verses: Verse[] = texts.map((t, k) => ({ v: String(k + 1), t }));
    for (const t of tables.slice(0, upto + 1)) garudaRows(i + 1, verses, t.rows);
    await writeChapter("matsya-purana", "sbh-mtp", "mtp", i + 1, verses);
    total += verses.length;
  }
  // (the scan pages of each paragraph, in the numbering before the tables: a guide for the proofreaders)
  if (process.env.MT_LOG) await writeFile(process.env.MT_LOG, [...log, ...where.map((x) => `page ${x}`)].join("\n"));
  console.log(`matsya-purana/sbh-mtp: ${parsed.length} chapters, ${total} verses (${splits} split at a sloka number), ${tables.length} tables`);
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
  else if (a === "matsya") await matsya();
  else if (a === "check" && (b === "markandeya" || b === "garuda")) await check(b);
  else throw new Error("usage: npx tsx scripts/import-puranas.ts markandeya | garuda | check <name>");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
