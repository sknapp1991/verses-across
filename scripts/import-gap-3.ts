/**
 * Gap list, batch 3 (docs/missing-texts-gap-list.md): public-domain texts from traditions the site does not hold yet.
 *
 *   npx tsx scripts/import-gap-3.ts                (all)
 *   npx tsx scripts/import-gap-3.ts saivite        (some)
 *
 *   saivite   Hymns of the Tamil Saivite Saints (F. Kingsbury and G. E. Phillips, Heritage of India series, Calcutta:
 *             Association Press, 1921): the 138 translated stanzas of the Devaram (Sambandar, Appar, Sundarar) and the
 *             Tiruvachakam (Manikka Vasahar) (the contents page says 136). Base: archive.org's ABBYY reading of the scan
 *             dli.ernet.247996, read line by line from its djvu.xml (the stanzas found by their numbers and by the space
 *             around them; a long line's turnover joined to it); each word settled by a vote of the OCR of five other
 *             scans of the 1921 printing; then every stanza read in full on the base scan's page images (SAIVITE_READ:
 *             the print's diacritics, ā ī ū ś ṇ ḍ ḷ ṛ è, which no OCR kept, lines the layout pass lost, and every word
 *             the vote left in doubt).
 *   mead      The Gnostic John the Baptizer (G. R. S. Mead, London: John M. Watkins, 1924), Part II, "From the John-Book
 *             of the Mandæans": Mead's 27 pieces translated from Lidzbarski's German of the Mandaean Book of John (Sidra
 *             d'Yahya) and two related texts, in his three groups. Base: archive.org's OCR of the scan bwb_C0-DBT-287,
 *             read from its djvu.xml (footnotes found by their closer spacing and note figures; headings by their
 *             capitals); each word settled by a vote of the OCR of three other scans of the 1924 printing; then every
 *             paragraph read in full on the base scan's page images (MEAD_READ). Mead's introduction, his remarks
 *             between the pieces (MEAD_REMARKS), the footnotes and Parts I, III and IV are left out.
 *   viveka    Vivekachudamani of Sri Sankaracharya (Swami Madhavananda, Mayavati: Advaita Ashrama, 1921): the English
 *             translation of the 580 verses (some printed as one, e.g. 93-4, so 567 numbered paragraphs). Base:
 *             archive.org's ABBYY reading of the 1921 scan vivekachudamanio00sankrich (the source of Wikisource's
 *             Vivekachudamani.djvu); witnesses: Windows' OCR of the same page images and, for ties only, the OCR of the
 *             1932 edition; then every verse read in full on the page images (VIVEKA_READ). The Sanskrit text, the
 *             translator's bracketed notes, the preface and the index are left out.
 *
 * Raw downloads: data/raw/gap-3/ (scans/: the OCR files; <key>-doubts.txt and <key>-text.tsv: what the readers worked
 * from). Introductions, the translators' notes between the stanzas, footnotes, the Tamil text, appendices and index are
 * left out. The prints' own misprints are kept as printed; only the OCR's departures from the print are corrected.
 * → data/texts/<work>/<version>/<book>/<n>.json
 */
import { writeFileSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { cached, resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";
import { englishVocab, keyOf } from "./lib/ocr-merge";
import { djvuLines, hyphenRule, lineWords, quotes, settle, tokens, type DLine, type Witness } from "./lib/ocr-settle";

const RAW = "gap-3";
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
type Chapter = { title: string; verses: Verse[] };

/** The hard checks every verse must pass before it is written. */
function check(where: string, t: string, oddQuotesOk = false) {
  if (/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\ufeff\ufffd]/.test(t)) throw new Error(`${where}: control or stray character: ${JSON.stringify(t.slice(0, 120))}`);
  if (!oddQuotesOk && (t.match(/"/g) ?? []).length % 2) throw new Error(`${where}: unbalanced double quotation marks: ${t.slice(0, 160)}`);
  if (!oddQuotesOk && /[“”]/.test(t) && (t.match(/“/g) ?? []).length !== (t.match(/”/g) ?? []).length) throw new Error(`${where}: unbalanced curly double quotation marks: ${t.slice(0, 160)}`);
  // (the print's own editorial brackets < > stay; tags do not)
  if (/\[\d+\]|_|\{\{|<\/?[a-z]+(?:\s+[a-z-]+=|\s*\/?>)|&[a-z]+;|\^/.test(t)) throw new Error(`${where}: markup left: ${t.slice(0, 120)}`);
  // (one blank line inside a verse is allowed: a stanza printed in two groups)
  // (the print's spaced points of omission, ". . .", and its asterisks for lost words, are not a stop set apart)
  if (/ {2}|^\s|\s$| [,;:.!?]|\n\n\n|^\n|\n$| \n|\n /.test(t.replace(/ ?\.(?: \.)+(?: (?=[,;:.]))?/g, ".").replace(/ ?\*(?: \*)*(?: (?=[,;:.]))?/g, "*"))) throw new Error(`${where}: spacing: ${JSON.stringify(t.slice(0, 120))}`);
}

async function writeBook(work: string, version: string, book: string, chapters: Chapter[], expect?: number, oddQuotes = new Set<string>()) {
  if (expect !== undefined && chapters.length !== expect) throw new Error(`${work}/${book}: ${chapters.length} chapters, expected ${expect}`);
  for (const [i, c] of chapters.entries()) {
    if (!c.verses.length) throw new Error(`${work}/${book} ${i + 1}: empty`);
    for (const v of c.verses) check(`${work}/${book} ${i + 1}:${v.v}`, v.t, oddQuotes.has(`${i + 1}:${v.v}`));
  }
  for (const k of oddQuotes) {
    const [c, v] = k.split(":").map(Number);
    const x = chapters[c - 1]?.verses.find((y) => +y.v === v);
    if (!x || (x.t.match(/"/g) ?? []).length % 2 === 0) throw new Error(`${work}/${book} ${k}: listed as unbalanced in the print, but it is not`);
  }
  for (const [i, c] of chapters.entries()) {
    await writeChapter(work, version, book, i + 1, c.verses, undefined, c.title);
  }
  const words = chapters.reduce((n, c) => n + c.verses.reduce((m, v) => m + v.t.split(/\s+/).length, 0), 0);
  console.log(`${work.padEnd(22)} ${version.padEnd(18)} ${book.padEnd(20)} ${String(chapters.length).padStart(3)} chapters ${String(chapters.reduce((n, c) => n + c.verses.length, 0)).padStart(5)} verses ${String(words).padStart(7)} words`);
}

// ───────────────────────────── scans ─────────────────────────────

const iaUrl = (id: string, file: string) => `https://archive.org/download/${id}/${encodeURIComponent(file)}`;
const iaText = (id: string, file: string) => cached(`${RAW}/scans`, `${id}.txt`, iaUrl(id, file)).then((t) => t.replace(/\r/g, ""));
const iaXml = (id: string, file: string) => cached(`${RAW}/scans`, `${id}_djvu.xml`, iaUrl(id, file));

/** A line of the base reading that belongs to a verse: its text, the PDF page (from 0), and the verse's key. */
type VLine = DLine & { key: string; turn?: boolean };

/**
 * The base's lines settled word by word by the witnesses (scripts/lib/ocr-settle.ts): other scans of the same printing
 * weigh 1. Returns each verse's lines, and writes what the vote left unsettled to data/raw/gap-3/<name>-doubts.txt.
 */
async function settleLines(name: string, lines: VLine[], wits: { id: string; file: string; weight?: number }[]) {
  const vocab = await englishVocab();
  const wtexts = await Promise.all(wits.map((w) => iaText(w.id, w.file)));
  const join = hyphenRule(lines.map((l) => l.t).join("\n"), wtexts, vocab);
  const words = lineWords(lines.map((l) => ({ t: l.t, kind: l.key })), join);
  const witnesses: Witness[] = wits.map((w, k) => ({ name: w.id, words: tokens(wtexts[k], join), weight: w.weight }));
  const r = settle(words.map((x) => x.w), words.map((x) => lines[x.line].page), witnesses, vocab);
  console.log(`${name}: ${words.length} words; ${r.changed} settled by the vote, ${r.added} put in, ${r.dropped} left out, ${r.doubts.length} doubts`);
  const around = (i: number) => words.slice(Math.max(0, i - 5), i + 6).map((x, k) => (k === Math.min(5, i) ? `[${x.w}]` : x.w)).join(" ");
  await writeFile(
    path.join(ROOT, "data", "raw", RAW, `${name}-doubts.txt`),
    r.doubts.map((d) => `${lines[words[d.at].line].key}\tpdf ${lines[words[d.at].line].page}\t${d.kind}\t${d.base} → ${d.chosen || "(left out)"}\t(${d.readings.join(" | ")})\t${around(d.at)}`).join("\n") + "\n",
  );
  // the lines again
  const out = lines.map(() => [] as string[]);
  words.forEach((x, i) => out[x.line].push(...r.out[i]));
  return lines.map((l, i) => ({ ...l, t: out[i].join(" ").replace(/ +([,;:.!?])/g, "$1").trim() }));
}

/**
 * Readings from the page images, one per line: "ref|as the vote left it|as printed" ("#" lines are notes; "\n" is a
 * line break, "¦" a "|"). The old text must stand exactly once in the verse; "ref|=|text" replaces the whole verse.
 * Every row must be used.
 */
function applyRead(name: string, table: string, verses: Map<string, string>) {
  let n = 0;
  const failed: string[] = [];
  for (const row of table.split("\n")) {
    if (!row.trim() || row.startsWith("#")) continue;
    const [ref, bad, good] = row.split("|").map((x) => x.replace(/\\n/g, "\n").replace(/¦/g, "|"));
    if (good === undefined) throw new Error(`${name}: bad row ${row}`);
    const t = verses.get(ref);
    if (t === undefined) throw new Error(`${name}: no verse ${ref}`);
    if (bad === "=") {
      verses.set(ref, good);
    } else if (bad === "-") {
      if (good) throw new Error(`${name} ${ref}: a deletion row has text`);
      verses.delete(ref);
    } else {
      const at = t.indexOf(bad);
      if (at < 0 || t.indexOf(bad, at + 1) >= 0) {
        failed.push(`${name} ${ref}: "${bad}" ${at < 0 ? "not found" : "found twice"} in: ${t.replace(/\n/g, " / ")}`);
        continue;
      }
      verses.set(ref, t.slice(0, at) + good + t.slice(at + bad.length));
    }
    n++;
  }
  if (failed.length) throw new Error(`${failed.length} rows did not apply:\n${failed.join("\n")}`);
  console.log(`${name}: ${n} readings from the page images`);
  // the text as read, for later checks (same refs as <name>-text.tsv)
  writeFileSync(path.join(ROOT, "data", "raw", RAW, `${name}-read.tsv`), [...verses].map(([ref, t]) => `${ref}\t${t.replace(/\n/g, " / ")}`).join("\n") + "\n");
}

/** A text dump for the readers: ref, PDF page(s), text (line breaks as " / "). */
async function dump(name: string, verses: Map<string, string>, pages: Map<string, number[]>) {
  await writeFile(
    path.join(ROOT, "data", "raw", RAW, `${name}-text.tsv`),
    [...verses].map(([ref, t]) => `${ref}\tpdf ${[...new Set(pages.get(ref) ?? [])].join(",")}\t${t.replace(/\n/g, " / ")}`).join("\n") + "\n",
  );
}

// ───────────────────────────── Hymns of the Tamil Saivite Saints ─────────────────────────────

const SAIVITE_BASE = { id: "dli.ernet.247996", xml: "247996-Hymns Of The Tamil Saivite Saints_djvu.xml" };
/** Other scans of the 1921 printing (each its own scan and OCR). */
const SAIVITE_WITS = [
  { id: "rkas.804.heritageofindias0000fkin", file: "rkas.804.heritageofindias0000fkin_djvu.txt" },
  { id: "hymnsoftamilsaiv0000fkin", file: "hymnsoftamilsaiv0000fkin_djvu.txt" },
  { id: "in.ernet.dli.2015.237183", file: "2015.237183.Hymns-Of_djvu.txt" },
  { id: "in.ernet.dli.2015.81312", file: "2015.81312.Hymmns-Of-The-Tamil-Saivite-Saints_djvu.txt" },
  { id: "hymnsoftamilsaiv00king", file: "hymnsoftamilsaiv00king_djvu.txt" },
];
/** The four poets: [first stanza, chapter title]. */
const SAIVITE_POETS: [number, string][] = [
  [1, "Sambandar"],
  [25, "Appar"],
  [65, "Sundarar"],
  [80, "Manikka Vasahar"],
];

/** Stanzas that run on from one English page to the next (checked on the page images; any other stanza ends with its page). */
const SAIVITE_RUNON = new Set<number>([]);
/** Readings from the page images (data/raw/gap-3/saivite-text.tsv read against the 1921 scan). */
const SAIVITE_READ = String.raw`
# Every stanza 1-136 read in full on the page images of dli.ernet.247996 by three readers (bands 1-45, 46-90, 91-136).
# Stanzas printed as prose (17, 20, 21, 65) are one line. The print's own forms kept: 'couch-shell' (40), 'Older are
# Thou' (99), 'Vēdāngas' (50) beside 'Vēdāṅgas' (55), 'Gaṅga's' (49) beside 'Gaṅgā' (76), 'Elōrembāvāy' (100) beside
# 'Ēlōrembāvāy' (99), 'did'st', 'can'st', 'dids't', lower-case 'thou'/'thine' where printed.
# ── stanzas 1-45 (pdf 25-67) ──
1|Great Brahma|Great Brahmā
1|lord Who\ndwelleth in famed Bramapuram old.|lord\nWho dwelleth in famèd Bramāpuram old.
2|conjoined still|conjoinèd still
2|Annamalai's|Aṇṇāmalai's
3|Neyttanam is|Neyttānam is
3|Neyttanam where|Neyttānam where
3|Kaviri's loud stream.|Kāviri's loud stream,
3|shall be banished.|shall be banishèd.
5|forehead.|forehead,
5|Siva's foot|Śiva's foot
5|Uma at|Umā at
8|fair Uma shares|fair Umā shares
8|Chirapalli's|Chirāpaḷḷi's
9|holy Alavay|holy Ālavāy
10|Brahma, being's|Brahmā, being's
10|and Vishnu could|and Vishṇu could
10|I pray.|I pray,
11|the vina into|the vīṇa into
11|For Siva's slave|For Śiva's slave
12|of Alavay|of Ālavāy
12|red-lipped Uma|red-lippèd Umā
13|=|Those who repeat it while love's tears outpour,\nIt gives them life, and guides them in the way.\n'Tis the true substance of the Vedas four,\nThe Lord's great name, wherefore 'Hail Śiva,' say.
14|in Arur|in Ārūr
15|in Arur|in Ārūr
15|severed be.|severed be,
16|In Arur, our loved one's gem.|In Ārūr, our loved one's gem,
16|wipe away.|wipe away,
17|=|Prostrate with fear at Thy feet she cries 'Lord with matted hair, my Refuge, Rider of the bull!' Lord of Maruhal where fresh water-lilies bloom, is it right to leave her in this anguish of heart?
18|slander speak. Such|slander speak.\nSuch
18|great Bramapuram|great Bramāpuram
19|punnai tree, Love|puṇṇai tree,\nLove
19|Senkattankudi|Senkāṭṭankuḍi
19|Lord Siva bow|Lord Śiva bow
20|=|This is Ālavāy, where dwells the flame-formed lord of hosts, giver of the four Vedas and their meaning, with the fair fish-eyed maid. Here, reigning like the goddess of good fortune, Mangaiyarkkarasi the Chōḷa king's daughter, braceletted chaste Pāṇḍiyan queen, daily serves and praises God.
21|=|This is Ālavāy, Śiva's abode. To those who forsake the world He reveals Himself as world-forsaking too. Head of the heavenly ones, He rides the one white bull. Praised is He by Kulachchiṛai, minister of that monarch who wears white ash, and loves to lay himself bare at the feet of Śiva's slaves.
22|Pandya's|Pāṇḍya's
22|infant weak.|infant weak,
23|holy Alavay|holy Ālavāy
23|the Pandyan ruler|the Pāṇḍyan ruler
24|the Brahmans pure|the Brāhmans pure
24|ill! I Let|ill! Let
25|Vishnu, spouse|Vishṇu, spouse
26|when Kailasa|when Kailāsa
26|Himal'ya's|Himāl'ya's
26|Tunganaimadam's|Tūṅgānaimāḍam's
# 27: the mark before 'His garland' is a smudge on the page, not a quotation mark (none closes it)
27|'His garland|His garland
27|In Puvanam|In Pūvaṇam
27|groves all green._|groves all green.
28|Chose Arur|Chose Ārūr
28|creative, immanent.|creative, immanent,
28|with Uma as|with Umā as
28|our Arur|our Ārūr
29|Virattanam's|Vīraṭṭānam's
30|Virattanam's|Vīraṭṭānam's
31|it sways.|it sways,
31|Virattanam's|Vīraṭṭānam's
32|Virattanam's|Vīraṭṭānam's
33|holy Ottiyur|holy Ottiyūr
34|lean upon.|lean upon,
34|holy Ottiyur|holy Ottiyūr
35|Ah! 1 wretched|Ah! wretched
36|in Punturutti|in Pūnturutti
37|of Aduturai|of Āḍutuṛai
38|that I need.|that I need,
39|the vina's|the vīṇa's
39|at even.|at even,
40|doth reign.|doth reign,
40|Our Sankara|Our Śaṅkara
41|lord Mahadev|lord Mahādēv
41|hands\ngiv n?|hands giv'n?
41|love Siva|love Śiva
41|of Ganga,|of Gaṅga,
42|Hail Siva, hail|Hail Śiva, hail
45|Siva, our flaming|Śiva, our flaming
# ── stanzas 46-90 (pdf 67-107) ──
46|Kuttalam's|Kuṭṭālam's
48|Vishnu|Vishṇu
49|Ganga's|Gaṅga's
49|Kaviri|Kāviri
49|Kongu's|Koṅgu's
50|Sastras'|Śāstras'
50|Vedangas|Vēdāngas
52|Whyclimbthe|Why climb the
52|Lord' of all|Lord of all.
53|upraised.|upraised,
53|Siva|Śiva
54|Siva|Śiva
55|Brahmans|Brāhmans
55|Vedas and Vedangas|Vēdas and Vēdāṅgas
55|locks of Siva|locks of Śiva
55|'Hail, Siva|'Hail, Śiva
56|dwell' by Kedila|dwell'st by Keḍila
57|Parvati|Pārvati
57|Aiyaru|Aiyāṛu
57|female led.|female led,
58|=|"O greatly loved, our King, our Lord, from all eternity,\nOur portion, our true mystic," thus from day to day I sing.\nO golden one, O hill of coral, I in love of Thee\nHave wandered far and wide, Athihai Vīraṭṭānam's king,\nHave wandered far the shining blossom of Thy foot to see.
59|=|Umā is Thy portion, whose words are like song.\nIn fair Maṛaikkāḍu men circle round Thee\nIn worship. O graciously open this door\nThat we Thy true servants Thy glory may see.
60|Vishnu, in Brahma,|Vishṇu, in Brahmā,
60|Perumpattapuliyur|Perumpattapuliyūr
61|Uma's|Umā's
61|Kailasa's|Kailāsa's
61|cry\nForgive our sin, " great|cry\n"Forgive our sin," great
61|beings all,_|beings all,
61|Avaduturai|Āvaḍutuṛai
62|conch-shell white.|conch-shell white,
63|letters five.|letters five,
63|Siva's|Śiva's
65|=|Ñānasambandar and Tirunāvukkarasar, skilled in the Tamil tongue, Nāḷaippōvān, learned Sūdan, Sākkiyan, Silandi, Kaṇṇappan, Kaṇampullan, these may do wrong, but yet Thou count'st it right. Hence have I come to the sounding anklets of Thy feet, O lord of Tiruppungūr with its pools where blossoms many a golden lotus gem.
66|=|Golden art Thou in Thy form, girt around with the fierce tiger's skin,\nFair shines Thy tangle of hair, crowned with blooms from the kondai's bright tree,\nSov'reign, great jewel art Thou, the red ruby of Maḷapāḍi,\nMother, on Thee, none but Thee, can my heart evermore fixèd be.
67|Uma,|Umā,
67|Malapadi|Maḷapāḍi
67|fixed|fixèd
68|Arur|Āṛūr
69|fount of grace.|fount of grace,
69|Venney-nallur|Veṇṇey-nallūr
69|Pennai|Peṇṇai
70|Venney-nallur|Veṇṇey-nallūr
70|Pennai|Peṇṇai
71|Venney-nallur|Veṇṇey-nallūr
71|Pennai|Peṇṇai
71|forswear r|forswear?
72|Kodumudi|Koḍumuḍi
72|tongue Hail, Siva'!|tongue 'Hail, Śiva'!
73|Kaviri|Kāviri
73|Kodumudi coolness lend.|Koḍumuḍi coolness lend,
73|'Hail, Siva'|'Hail, Śiva'
74|=|The young saint refuge sought from Death;\nTo save him, Thou grim Death did'st slay,\nSuch deeds Thy might accomplisheth,\nAnd I who have beheld them pray\n"O Father, should dread Yama press\nOn me, forbid him. 'Tis my slave';\nDo Thou in green Pungūr confess.\nI've reached Thy foot, and Thou can'st save."
75|Kolili's|Kōḷili's
75|Kupdaiyur|Kuṇḍaiyūr
76|Ganga|Gaṅgā
76|Kuodiyur|Kuṇḍaiyūr
76|78 era,|I pray.
77|Puhalur|Puhalūr
77|supplied.|supplied,
78|Bhima's|Bhīma's
78|Pari's|Pāri's
78|Puhalur|Puhalūr
79|Ketaram's|Ketāram's
79|Vishnu|Vishṇu
80|I shout, "\nVictory, victory, praise! "\nLord|I shout,\n"Victory, victory, praise!"\nLord
81|Vishnu|Vishṇu
83|Siva wreathed with honeyed blossoms, " When|Śiva wreathed with honeyed blossoms, "When
83|to me? " I cry|to me?" I cry
84|non-being too.|non-being too,
85|this, " O Bull|this, "O Bull
85|Heaven's Lord, true|Heaven's Lord," true
85|dead stone! 93|dead stone!
86|saying " Come|saying "Come
86|deeds, " and|deeds," and
86|wail— woe's me— nor|wail—woe's me—nor
88|Uma is|Umā is
# 88 runs on to pdf 107 (book p. 95): its last four lines, which the layout pass lost
88|our sovereign, He|our sovereign, He\nCame down in grace and made e'en me to be His very own.\nHenceforth before no man I bow; I fear but Him alone.\nNow of His servants' servants I have joined the sacred throng,\nAnd ever more and more I'll bathe in bliss, with dance and song.
# ── stanzas 91-136 (pdf 109-139) ──
91|compassed.|compassèd.
92|great as sweet.|great as sweet,
93|poisonous mango tree.\nThey|poisonous mango tree,\nThey
93|keep Me?|keep me.
94|bull. Thou mad' me|bull, Thou mad'st me
94|Uttarakosamangai old|Uttarakōsamaṅgai old
95|Uttarakosamangai's|Uttarakōsamaṅgai's
95|Parvati|Pārvati
95|Arur|Ārūr
96|Uttarakosamangai's|Uttarakōsamaṅgai's
97|Uttarakosamahgai's|Uttarakōsamaṅgai's
99|Elorembavay.|Ēlōrembāvāy.
100|=|"Sure for Thy child there is refuge with Thee,"\nTrembling we take up the cry.\nHear, O our Lord, while we bring Thee one plea,\nGrant but one boon for our joy.\nMay only Thy lovers rest on our breast,\nLet our hands' labour be theirs.\nOnly on such our eyes night and day rest,\nThen sun rise west, east, who cares?\nElōrembāvāy.
101|bathe; For|bathe;\nFor
102|=|"His form is smeared with ashes white; the snake His strange adornment is;\nThe secret scriptures utters He: what kind of god, my friend, is this?"\n"Why talk of ash-smear, holy speech, adornment strange? This only know,\nThis god, of every living thing is the true nature. Chāḷalō."
103|=|"My father and my master, He of all men Lord supreme, is clad\nWith but a hanging loin-cloth stitched; pray tell me, friend, is He not mad?"\n"The Vedas four with meaning fraught, the everlasting Śāstras, know\nThat these are but the threads whereof is wove His loin-cloth. Chāḷalō."
104|=|"The burning-ground's His temple fine; the tiger's skin His raiment is;\nFather or mother hath He none; He's all alone; my friend, see this."\n"Though He no parents hath, no kin, yet should His anger kindle, lo,\nThe whole wide world would straightway turn to dust and ashes. Chāḷalō."
105|=|"Though I am but a cur, yet when I turned to Him who hath no end,\nInto a sea of bliss He made me sink o'erwhelmed; see this, my friend."\n"Those holy feet that sank thee in the sea of bliss o'erwhelmèd, know,\nE'en to the very gods in heav'n they're richest treasure. Chāḷalō."
# 106: the print has no space in "quite,(Fly"; one is put in, as in every other refrain line
106|=|Bent was the bow, begun the fight,\nThe castles three were 'whelmèd quite, (Fly, undī)\nThree castles blazing with one light. (Fly, undī)
107|=|One bolt in Śiva's hand saw we,\nOne single bolt for castles three, (Fly, undī)\nAnd e'en that one scarce needed He. (Fly, undī)
108|=|Cleft lay the car at His foot's tread,\nThe axle was all shatterèd, (Fly, undī)\nThree castles ruined lay and dead. (Fly, undī)
109|Yet see.|Yet see,
109|Tonokkam|Tōṇōkkam
111|Scorning me not. He|Scorning me not, He
112|compelled me.|compelled me,
113|self-deceived,|self-deceivèd,
113|me received.|me receivèd.
114|honey 'd orchard groves. Heav'n|honey'd orchard groves.\nHeav'n
# 115-118: each printed as two groups of eight lines; the second group of 116-118 was lost by the layout pass
115|=|Hail to Thee, treasure rare,\nSource of all prosperity,\nDawn has come, at Thy feet,\nFlowers themselves, fair flowers lay we.\nPraising Thee, we await\nSmiles that blossom fair and sweet\nIn Thy face, as we fall\nProne adoring at Thy feet.\n\nŚiva, Lord, dweller in\nPerunduṛai, where expand\nLotus flowers, petalled white,\nIn the cool moist pasture land,\nThou whose flag is the bull,\nThou the Lord of all my ways,\nNow O Lord of us all,\nFrom Thy couch rise in Thy grace.
116|=|Now anigh Indra's East\nDraws the sun; dark flies apace\nAt the dawn; and the sun\nOf the kindness in Thy face\nRiseth high'r, ever high'r,\nAs like fair flowers opening,\nEyes unclose from their sleep,\nEyes of Thee our beauteous king.\n\nHear how now clouds of bees\nHumming bright fill all the air.\nŚiva, Lord, dweller in\nHoly Perunduṛai fair,\nThou wilt come to bestow\nFavours rich, Oh shew Thy face!\nMountain-joy, ocean-bliss,\nFrom Thy couch rise in Thy grace.
117|=|Cocks now crow to the morn,\nWhile the cuckoos loudly call;\nLittle birds sweetly sing,\nAnd the conch-shell sounds o'er all;\nLight of stars fades away\nInto common light of day;\nDawn and sun come as one,\nNow to us, O God, display\n\nIn Thy love Thy twin feet,\nGracious, decked with anklets rare.\nŚiva, Lord, dweller in holy Perunduṛai fair,\nHard for all men to find,\nYet to me Thou shewedst Thy face.\nNow O Lord of us all,\nFrom Thy couch rise in Thy grace.
118|=|On this side some men play\nLutes and vīṇas sweet of sound;\nOn that side some men chant\nAncient Ṛik, their songs resound;\nIn their hands some have brought\nWreaths of many blossoms wove;\nSome bow down, some men weep,\nSome men sway, o'ercome by love;\n\nClasping hands o'er their heads,\nOthers stand with reverent air;\nŚiva, Lord, dweller in\nHoly Perunduṛai fair,\nEven me didst thou save;\nSweet to me have been Thy ways.\nNow, O Lord of us all,\nFrom Thy couch rise in Thy grace.
119|dost abide.|dost abide,
120|O Siva, Perundurai's|O Śiva, Perunduṛai's
120|mine? Passion's Pain|mine?
121|to me. Longings for Death|to me.
122|=|Our lord supreme, both earth and heav'n indwelling,\nSee how I have no other help but Thee.\nThou king of Śiva's world, bright beyond telling,\nDweller in Perunduṛai, look on me.\nWho'll hear my cry, who list to my complaining,\nIf Thou Thy grace deny, who saved'st me?\nI find in sea-girt earth no joy remaining.\nNow let Thy grace speak, bid me come to Thee.
123|=|In Thee she dwells whose feet than down are softer;\nSee how I have no other help but Thee.\nThou king of Śiva's world, my gracious master,\nDweller in Perunduṛai, look on me.\nFear holds me; for, in dark confusion godless,\nI did forget the grace that savèd me.\nDog and deceitful am I. Life is joyless.\nNow let Thy grace speak, bid me come to Thee.
124|=|In Thee she dwells whose ancient praise is faultless;\nSee how I have no other help but Thee.\nThou king of Śiva's world, the bright moon wearing,\nDweller in Perunduṛai, look on me.\nWhom save Thee could I worship with my praises?\nCan any other refuge give for me?\nO Rider of the bull, my life is joyless.\nNow let Thy grace speak, bid me come to Thee.
125|=|O lord of Perunduṛai, place of peace,\nTo them who call Thy name, beyond compare\nTrue joy art Thou. Thou mad'st my woe to cease\nWhen good and ill deeds done were balanced fair.\nThen lest unwith'ring seeds of birth should grow,\nIn Kaḷukunḍu Thy fair self didst shew.
126|Vishnu, and in Perundurai|Vishṇu, and in Perunduṛai
126|Brahman|Brāhman
127|love not Siva|love not Śiva
127|Abiding Perundurai|Abiding Perunduṛai
128|O Hara, King sublime.|O Hara, King sublime,
128|In Perundurai|In Perunduṛai
129|Perundurai old|Perunduṛai old
129|cry " Wilt|cry "Wilt
130|feigned|feignèd
131|ecstasy.|ecstasy,
132|=|King of the heavenly ones! All-filling Excellence!\nE'en to vile me Thou Thy wonders hast shown;\nBalm of true bliss, ending false earthly bliss of sense,\nThou my whole household did'st take for Thine own.\nMeaning of holy writ! Wondrous Thy glory!\nTrue wealth, our Śiva, to Thee, Lord, I cling.\nNever to loose my hold, firmly I cling to Thee;\nWhere canst Thou go, leaving me sorrowing?
133|boundless\nsea,|boundless sea,
134|Thou hast saved me|Thou hast savèd me
134|that deceived me|that deceivèd me
134|cling to\nThee;|cling to Thee;
135|learned men's|learnèd men's
135|Kuttalam's|Kuttālam's
135|the cow.|the cow,
# ── stanzas 137-138 (pdf 139), read in full by the sample reader ──
138|great!— to|great!—to
`;

async function saivite() {
  const vocab = await englishVocab();
  const pages = djvuLines(await iaXml(SAIVITE_BASE.id, SAIVITE_BASE.xml));
  const english = (t: string) => {
    const ws = t.split(/\s+/).map(keyOf).filter((w) => w.length > 1);
    const known = ws.filter((w) => vocab.has(w));
    return known.filter((w) => w.length > 2).length >= 2 && known.length / ws.length >= 0.4;
  };
  const first = pages.findIndex((ls) => ls.some((l) => /^We begin with the first verse/.test(l.t)));
  const last = pages.findIndex((ls) => ls.some((l) => /^APPENDIX/.test(l.t)));
  if (first < 0 || last < first) throw new Error(`saivite: bounds ${first} ${last}`);
  // the book's line spacing
  const step = median(pages.slice(first, last).flatMap((ls) => ls.slice(1).map((l, k) => l.top - ls[k].top)).filter((d) => d > 10 && d < 60));
  // running heads (the poet's name in capitals, or the book's title, with the page number), and signature figures
  const furniture = (l: DLine) => /HYMNS O[FPr]|VASAHAR|SWAM[Il1]|SAMBANDAR|SUNDARA/i.test(l.t) || /^[\d\s]+$/.test(l.t) || (l.t.replace(/[^A-Za-z]/g, "").length > 3 && l.t === l.t.toUpperCase());
  const START = /^(\d{1,3}) ?[.,] ?(\S.*)?$/;
  const lines: VLine[] = [];
  let open = 0; // the stanza a page's top lines may still belong to
  let next = 1;
  for (let p = first; p < last; p++) {
    const ls = pages[p]
      .slice()
      .sort((a, b) => a.top - b.top)
      .filter((l, k) => !(k < 2 && furniture(l)) && !/^[\d\s]+$/.test(l.t) && l.t.replace(/[^A-Za-z]/g, "").length > 0);
    // a page of Tamil text is passed over (a stanza may run on to the next English page)
    if (!ls.some((l) => english(l.t))) continue;
    const right = Math.max(...ls.map((l) => Math.max(...l.boxes.map((b) => b[2]))));
    const left = Math.min(...ls.map((l) => l.x));
    let cur = open;
    let prev: DLine | undefined;
    for (const [k, l] of ls.entries()) {
      const m = START.exec(l.t.trim());
      const gap = k > 0 ? l.top - ls[k - 1].top : 0;
      // a stanza's number, with its first line (or alone, the line after it)
      const firstLine = m && (m[2] ? m[2] : ls[k + 1]?.t ?? "");
      if (m && +m[1] === next && next <= 138 && english(firstLine || "")) {
        cur = next++;
        lines.push({ ...l, key: String(cur) });
        prev = l;
        continue;
      }
      // the stanza ends at a wider space (the translators' notes follow), or where an English page starts with prose
      if (cur && (gap > step * 1.5 || (k === 0 && !SAIVITE_RUNON.has(cur)))) {
        if (k === 0 && process.env.SHOW_RUNON) console.log(`RUNON? stanza ${cur} → pdf ${p}: ${l.t}`);
        cur = 0;
      }
      if (!cur) continue;
      // a long line's turnover: set well in from the line above, which runs to the right margin
      const pr = prev ? Math.max(...prev.boxes.map((b) => b[2])) : 0;
      const turn = !!prev && prev.page === l.page && /^\d+[.,]? ?$/.test(prev.t) === false && pr >= right - (right - left) * 0.05 && l.x - prev.x >= step * 1.4;
      lines.push({ ...l, key: String(cur), turn });
      prev = l;
    }
    open = cur;
  }
  if (next !== 139) throw new Error(`saivite: stanzas up to ${next - 1}, expected 138`);
  const settled = await settleLines("saivite", lines, SAIVITE_WITS);
  const verses = new Map<string, string>();
  const pageOf = new Map<string, number[]>();
  for (const l0 of settled) {
    // (double quotation marks closed up to the words they stand by, line by line: what the readers worked from)
    const l = { ...l0, t: l0.t.replace(/" ([^"]*?) "/g, '"$1"') };
    const t = verses.has(l.key) ? l.t : l.t.replace(START, "$2").trim();
    if (!t) continue;
    verses.set(l.key, verses.has(l.key) && verses.get(l.key) ? `${verses.get(l.key)}${l.turn ? " " : "\n"}${t}` : t);
    pageOf.set(l.key, [...(pageOf.get(l.key) ?? []), l.page]);
  }
  await dump("saivite", verses, pageOf);
  applyRead("saivite", SAIVITE_READ, verses);
  const chapters: Chapter[] = SAIVITE_POETS.map(([from, title], i) => {
    const to = SAIVITE_POETS[i + 1]?.[0] ?? 139;
    const vs: Verse[] = [];
    for (let n = from; n < to; n++) vs.push({ v: String(n), t: verses.get(String(n))! });
    return { title, verses: vs };
  });
  await resetVersion("tamil-saivite-hymns", "kingsbury-phillips");
  await writeBook("tamil-saivite-hymns", "kingsbury-phillips", "tamil-saivite-hymns", chapters, 4);
}

// ───────────────────────────── The Mandaean John-Book (Mead) ─────────────────────────────

const MEAD_BASE = { id: "bwb_C0-DBT-287", xml: "bwb_C0-DBT-287_djvu.xml" };
/** Other scans of the 1924 printing. */
const MEAD_WITS = [
  { id: "gnosticjohnbapti00mead", file: "gnosticjohnbapti00mead_djvu.txt" },
  { id: "gnostic-john-the-baptizer", file: "Gnostic John the Baptizer_djvu.txt" },
  { id: "gnostic-john-the-baptizer-by-g.-r.-s.-mead", file: "gnostic-john-the-baptizer by G. R. S. Mead_djvu.txt" },
];
/** The pieces, in the print's order: [book, the heading's first words as the base OCR has them, title]. */
const MEAD_PIECES: [string, RegExp, string][] = [
  ["john-the-baptizer", /^PORTENTS AT JOHN/, "Portents at John's Birth (§ 18)"],
  ["john-the-baptizer", /^JOHN.S PROCLAMATION CONCERNING/, "John's Proclamation concerning Himself and His Assumption of the Prophet's Mantle (§ 19)"],
  ["john-the-baptizer", /^JOHN.S LIGHT-SHIP/, "John's Light-ship (§ 20)"],
  ["john-the-baptizer", /^JOHN THE ASCETIC/, "John the Ascetic (§ 21)"],
  ["john-the-baptizer", /^OF JUDGMENT-DAY/i, "Of Judgment-Day (§ 25)"],
  ["john-the-baptizer", /^THE LETTER OF TRUTH/, "The Letter of Truth (§ 26)"],
  ["john-the-baptizer", /^JOHN.S INVULNERABILITY/, "John's Invulnerability (§ 27)"],
  ["john-the-baptizer", /^JOHN AND THE BAPTISM OF JESUS/, "John and the Baptism of Jesus (§ 30)"],
  ["john-the-baptizer", /^JOHN.S MARRIAGE/, "John's Marriage (§ 31)"],
  ["john-the-baptizer", /^JOHN ON HIS OWN PASSING/, "John on his own Passing (§ 31 contd.)"],
  ["john-the-baptizer", /^JOHN.S BIRTH, UPBRINGING/, "John's Birth, Upbringing and First Appearance (§ 32)"],
  ["john-the-baptizer", /^JOHN.S ANSWER TO JESUS/, "John's Answer to Jesus concerning the Angel of Death (§ 33)"],
  ["breach-with-judaism", /^MIRYAI IS EXPELLED/, "Miryai is expelled from Jewry (§ 34)"],
  ["breach-with-judaism", /^A VARIANT OF THE ABOVE/, "A Variant of the Above from the Oxford MS."],
  ["breach-with-judaism", /^THE EXILED COMMUNITY/, "The Exiled Community settle on the Euphrates (§ 35)"],
  ["breach-with-judaism", /^THE JEWS PERSECUTE/, "The Jews persecute the Mandaeans (§ 35 contd.)"],
  ["breach-with-judaism", /^THEY BEG THEM TO RETURN/, "They beg them to Return (§ 35 contd.)"],
  ["typical-extracts", /^THE FISHER OF SOULS SAGA/, "The 'Fisher of Souls' Saga (§§ 36-39)"],
  ["typical-extracts", /^T\w\w LIGHT-SHIP OF THE FISHER/i, "The Light-ship of the Fisher (§ 37)"],
  ["typical-extracts", /^THE GOOD FISHER REJECTS/i, "The Good Fisher rejects the Overtures of the Evil Ones and overwhelms them (§ 38)"],
  ["typical-extracts", /^THE FINAL SUBMISSION/, "The Final Submission of the Evil Fishers (§ 39)"],
  ["typical-extracts", /^THE GOOD SHEPHERD/, "The Good Shepherd (§ 11)"],
  ["typical-extracts", /^THE LOVING SHEPHERDS/i, "The Loving Shepherds of the Good Shepherd (§ 12)"],
  ["typical-extracts", /^T\w\w TREASURY OF LIFE/i, "The Treasury of Life (§ 57)"],
  ["typical-extracts", /^IN THE BEGINNING/, "In the Beginning (§ 13)"],
  ["typical-extracts", /^EXHORTATIONS/, "Exhortations (§ 47)"],
  ["typical-extracts", /^THE SONG OF THE POOR/i, "The Song of the Poor's Exaltation"],
];
/** Mead's own remarks between the pieces (set in the larger type): the first words of each paragraph, left out. */
const MEAD_REMARKS = [/^UNDER the first two headings/, /^We will begin with/, /^The next piece I have selected/, /^That the Mand/, /^That the moral instruction/, /^The Mand\S* possess a rich/];
/** Footnotes the layout pass did not catch (their figures lost by the OCR; read on the page images): first words, left out. */
const MEAD_NOTES = [/^The original suggests a head-covering/, /^The celestial spheres\.$/, /^The World-Mother-Spirit\.$/, /^Bait of some kind presumably/, /^That is, presumably, fill the whole/];
const MEAD_BOOKS = ["john-the-baptizer", "breach-with-judaism", "typical-extracts"];
/** Readings from the page images (data/raw/gap-3/mead-text.tsv read against the bwb_C0-DBT-287 scan). */
const MEAD_READ = String.raw`
# Every paragraph read in full on the page images of bwb_C0-DBT-287 by six readers (chapters 1-3, 4-8, 9-12, 13-17,
# 18-21, 22-27). The print's diacritics (ā ē ī ō ū ṣ ṭ), its æ and Æ, its grave accents (praisèd, belovèd), and its
# spaced points of omission are put back; note figures the OCR read as ' or a digit are taken out. Paragraphs the layout
# pass split are joined, and footnotes and Mead's remarks it let through are deleted ("-"). Kept as printed: 'Thou has
# not made' (4:5), 'trangressions' (5:2), 'I attest not myself' (8:3), 'a girl wanton' (8:13), 'Birhām' (9:8), 'is 't'
# (1:10), 'doming of blasphemy' (17:5), 'Gold forge we', 'thou will circle' (17:10), 'If a thief come and steals' (23:6),
# 'naughtness' (27:2), 'Eu-phrates' (15:2). Rows of asterisks between paragraphs are left out; asterisks marking lost
# words inside a paragraph are kept. The Song of the Poor's Exaltation (27:2-3) keeps the print's verse lines (a
# turnover joined); no blank line falls inside 27:2 on pp. 94-96 (the p. 93/94 page break cannot show one).
# ── chapters 1-3 (pdf 48-56) ──
1:3|priests: "|priests:
1:4|In my vision of the night|"In my vision of the night
1:4|(Aba Saba) Zakhria; three heaven-lights appeared.' The sun|(Abā Sābā) Zakhriā; three heaven-lights appeared. The sun
1:4|into Judea,|into Judæa,
1:4|rose by day. "|rose by day."
1:5|tears flow.' Shilai|tears flow. Shilai
1:5|Tab-Ydmin' gives|Ṭāb-Yōmīn gives
1:6|Lilyukh,' that|Lilyukh, that
1:6|hand of Tab-Yomin. Tab-Yomin took|hand of Ṭāb-Yōmīn. Ṭāb-Yōmīn took
1:6|stay. Tab-Yomin drew near to Lilyukh. Tab-Yomin stepped|stay. Ṭāb-Yōmīn drew near to Lilyukh. Ṭāb-Yōmīn stepped
1:6|dreams, [the above paragraph is repeated verbally down to]... and|dreams, . . . [the above paragraph is repeated verbally down to] . . . and
1:7|shall bear child.|shall bear a child.
1:7|for Yohana shall|for Yōhānā shall
1:8|Old Father Zakhria: Yohana will|Old Father Zakhriā: Yōhānā will
1:9|=|Ṭāb-Yōmīn took the letter and in haste made off to Jerusalem. He came and found all the priests sitting in sorrow. He took the letter and laid it in the hand of Elizar. He (E.) opens it and reads it and finds in it wondrous discourses. He opens it and reads it and sees what stands therein written. He reads it in silence and gives them no decision about it. Elizar then took it and laid it in the hand of Old Father Zakhriā. He (Z.) opens it and reads it and sees what stands therein written. He reads it in silence and gives no decision about it. Elizar now opened his mouth and spake to Old Father Zakhriā: "Old Father, get thee gone from Judæa, lest thou stir up strife in Jerusalem." Old Father then raised his right hand and smote on the head Elizar: "Elizar, thou great house, thou head of all the priests! If thou in thy inner [part] knewest thy mother, thou wouldst not dare come into our synagogue. If thou in thy inner [part] knewest, thou wouldst not dare read the Torah. For thy mother was a wanton. A wanton was she, who did not match with the house of her husband's father. As thy father had not the hundred gold staters for writing her the bill of divorcement, he abandoned her straightway and enquired not for her. Is there a day when I come and look forth, and see not Mīshā bar Amrā? Yea, is there a day when I come without praying in your synagogue, that you (pl.) should be false and dishonest and say a word which you have ne'er heard about me? Where is there a dead man who becomes living again, that Enishbai should bear a child? Where is there a blind man who becomes seeing, where is there a lame man for whom his feet [walk again], and where is there a mute who learns [to read in] a book, that Enishbai should bear a child? It is two and twenty years to-day that I have seen no wife. Nay, neither through me nor through you will Enishbai bear a child."
1:10|Old Father Zakhria, [they said]|Old Father Zakhriā, [they said]
1:10|dreams in Judea,|dreams in Judæa,
1:10|all that Misha has|all that Mīshā has
1:10|seen. Yohana will|seen. Yōhānā will
1:10|and what is that follows|and what is 't that follows
1:11|said to Old Father Zakhria, [they|said to Old Father Zakhriā, [they
1:11|"Old Father Zakhria, be|"Old Father Zakhriā, be
1:11|age. Yohana will be born, Yohana will|age. Yōhānā will be born, Yōhānā will
1:12|Old Father Zakhria, [they|Old Father Zakhriā, [they
1:12|thy race' and thy fathers, from whom thou hast come forth. [there|thy race and thy fathers, from whom thou hast come forth. . . . [there
1:12|ending with]... Tab-Yomin and|ending with] . . . Ṭāb-Yōmīn and
1:12|no sons." Yet in their old age' each of them had ason.' They|no sons. Yet in their old age each of them had a son. They
1:12|Yea, Yohana will be born and will be called prophet in Jerusalem. "|Yea, Yōhānā will be born and will be called prophet in Jerusalem."
1:13|If Yohana receives|If Yōhānā receives
1:14|They' have|They have
2:1|Yahya proclaims in the nights, Yohana on|Yahyā proclaims in the nights, Yōhānā on
2:2|YAHYA proclaims in the nights and says: "|YAHYĀ proclaims in the nights and says:
2:3|Through my Father's|"Through my Father's
2:3|The Seven' put|The Seven put
2:3|in Judea,|in Judæa,
2:3|the defective,' not|the defective, not
2:3|Sun-day,' and|Sun-day, and
2:3|Nibdai,' who|Nibdai, who
2:3|Mighty.' They|Mighty. They
2:3|no defect is in me.|no defect is in me."
2:4|When Yahya said|When Yahyā said
2:4|Twelve' made|Twelve made
2:4|has been bestowed upon|has been bestowèd upon
2:4|Adam, the Man,' the|Adam, the Man, the
2:4|unto Ram,' the Man|unto Rām, the Man
2:4|Shurbai,' the Man|Shurbai, the Man
2:4|Shum bar Na,—has|Shum bar Nū,—has
2:4|O Yahya, that|O Yahyā, that
2:4|ascend x The house|ascend The house
2:4|guard-houses.'" "|guard-houses."
2:5|=|And Life is victorious.
3:1|Yahya proclaims in the nights, Yohana on|Yahyā proclaims in the nights, Yōhānā on
3:2|YAHYA proclaims|YAHYĀ proclaims
3:2|Court(? Corona)|Court (? Corona)
3:2|blow not.'"|blow not."
3:3|unto Yahya: "Thou|unto Yahyā: "Thou
3:3|mashklil,' which|mashklil, which
3:3|waters.' If|waters. If
3:3|Thereon Yahya opened|Thereon Yahyā opened
3:3|together' with|together with
3:3|thy house' plays|thy house plays
3:3|spouse,' and|spouse, and
3:3|If she then" has fulfilled her vow, and she departs, "she|If she then has fulfilled her vow, and she departs, she
3:4|praiséd|praisèd
# ── chapters 4-8 (pdf 57-65) ──
4:1|=|Yahyā proclaims in the nights, Yōhānā on the Night's evenings.
4:2|=|YAHYĀ proclaims in the nights and speaks: "Stand not I here alone? I go to and fro. Where is a prophet equal to me? Who makes proclamation equal to my proclamations, and who doth discourse with my wondrous voice?"
4:3|=|When Yahyā thus spake, the two women weep. Miryai and Enishbai weep, and for both tears flow. They say: "We will go hence, and do thou stay here; see that thou dost not bring us to stumble.—I (M.) will go hence, and do thou stay here; see that thou dost not bring me to stumble.—I (E.) will go hence, and do thou stay here; see that thou dost not fill me with sorrow."
4:4|=|Then Yahyā opened his mouth and spake to Enishbai in Jerusalem: "Is there any who could take my place in the height? Is there any who could take my place in the height, so that thou mayest pay for me ransom? If thou canst pay for me ransom, then bring thy jewels and ransom me. If thou canst pay for me ransom, then bring thy pearls and ransom me. If thou canst pay for me ransom, then bring thy gold and ransom me."
4:5|=|Thereon Enishbai opened her mouth and spake to Yahyā in Jerusalem: "Who is thy equal in Judæa, who is thy equal in Jerusalem, that I should look on him and forget thee?"—"Who is my equal, who is my equal, that thou shouldst look on him and forget me? Before my voice and the voice of my proclamations the Torah disappeared in Jerusalem. Before the voice of my discourse the readers read no more in Jerusalem. The wantons cease from their lewdness, and the women go not forth to the . . . . Hither [to me] come the brides in their wreaths, and their tears flow down to the earth. The child in the womb of his mother heard my voice and did weep. The merchants trade not in Judæa, and the fishers fish not in Jerusalem. The women of Israel dress not in dresses of colour, the brides wear no gold and the ladies no jewels. Women and men look no more at their face in a mirror. Before my voice and the voice of my proclamations the water rose up to the pillars. Because of my voice and the voice of my proclamations the fish brought to me their greetings. Before my voice and the voice of my proclamations the birds made obeisance and said: "Well for thee, and again well for thee, Yahyā, and well for the Man whom thou dost worship. Thou hast set thyself free and won thy release, O Yahyā, and left the world empty. The women have not led thee away with their lewdness, and their words have not made thee distracted. Through sweet savours and scents thou hast not forgotten thy Lord from thy mind. Thou has not made thyself drunken with wine and hast done no deeds of impiety. No backsliding has seized on thee in Jerusalem. Thou hast set thyself free and won thy release and set up thy throne for thee in Life's House."
5:1|=|Yahyā proclaims in the nights, Yōhānā on the Night's evenings.
5:2|=|YAHYĀ proclaims and speaks: "Ye nobles, who lie there, ye ladies, who will not awaken,—ye who lie there, what will you do on the Day of the Judgment? When the soul strips off the body, on Judgment-Day what will you do? O thou distracted, jumbled-up world in ruin! Thy men die, and thy false scriptures are closed. Where is Adam, the First Man, who was here head of the æon? Where is Hawwā (Eve), his wife, out of whom the world was awakened to life? Where is Shit-il (Seth), son of Adam, out of whom worlds and æons arose? Where is Rām and Rūd, who belonged to the Age of the Sword? Where are Shurbai and Sharhab-ēl, who belonged to the Age of the Fire? Where is Shum bar Nū (Shem, son of Noah), who belonged to the Age of the Flood? All have departed and have not returned and taken their seats as Guardians in this world. [The Last Day] is like a feast-day, for which the worlds and the æons are waiting. The Planets are [like] fatted oxen, who stand there for the Day of the Slaughter. The children of this world are [like] fat rams, who stand in the markets for sale. But as for my friends, who pay homage to Life, their sins and trangressions will be forgiven them."
6:2|=|[Yōhānā is apparently speaking.]
6:3|=|I TAKE no delight in the æons, I take no delight in all of the worlds. I take no delight in the æons * * * by the Letter of Truth which has come hither.
6:4|=|They took the Letter and put it in the hand of the Jews. These open it, read in it and see that it does not contain what they would, that it does not contain what their soul wills. They took the letter and put it in the hand of Yōhānā. "Take, Rab Yōhānā," say they to him, "Truth's Letter, which has come here to thee from thy Father." Yōhānā opened it and read it and saw in it a wondrous writing. He opened it and read in it and became full of life. "This is," says he, "what I would, and this does my soul will."
6:5|=|Yōhānā has left his body; his brothers make proclamations, his brothers proclaim unto him on the Mount, on Mount Karmel. They took the Letter and brought it to the Mount, to Mount Karmel. They read out of the Letter to them and explain to them the writing,—to Yaqif and Beni-Amin and Shumēl. They assemble on Mount Karmel.
6:7|=|Gnosis of Life who is far from the height [writes]:
6:8|=|"I have come unto thee, O Soul, whom Life has sent into this world. In robes of the Eight went I into the world. I went in the vesture of Life and came into the world. The vesture I brought of the Seven, I went as far as the Eight. The vesture of the Seven I took and took hold of the Eight with my hand. [I have taken them] and I take them, and I will take them and not let them go. I have taken them and hold them fast, and the wicked spirits shall change into good.
6:9|=|"Wherefor do ye weep, generations, wherefor weep ye, O peoples? Wherefor fadeth your splendour? For you have I brought my Image, I betook myself into the world."
7:1|=|Yahyā proclaims in the nights, Yōhānā on the Night's evenings.
7:2|=|YAHYĀ proclaims in the nights and speaks: "Is there any one greater than I? They measure my works; my wage is assayed and my crown, and my praise brings me on high in peace."
7:3|=|Yaqif leaves the house of the people, Beni-Amin leaves the temple, Elizar, the great house, leaves the dome of the priests. The priests spake unto Yahyā in Jerusalem: "Yahyā, go forth from our city! Before thy voice quaked the house of the people, at the sound of thy proclamations the temple did quake, at the sound of thy discourse quaked the priests' dome." Thereon Yahyā answered the priests in Jerusalem: "Bring fire and burn me; bring sword and hew me in pieces." But the priests in Jerusalem answered to Yahyā: "Fire does not burn thee, O Yahyā, for Life's Name has been uttered o'er thee. A sword does not hew thee in pieces, O Yahyā, for Life's Son rests here upon thee."
8:1|=|Yahyā proclaims in the nights, Yōhānā on the Night's evenings.
8:2|=|YAHYĀ proclaims in the nights.—Glory rises over the worlds.
8:3|=|Who told Yeshu (Eshu)? Who told Yeshu Messiah, son of Miryam, who told Yeshu, so that he went to the shore of the Jordan and said [unto Yahyā]: "Yahyā, baptize me with thy baptizing and utter o'er me also the Name thy wont is to utter. If I show myself as thy pupil, I will remember thee then in my writing; I attest not myself as thy pupil, then wipe out my name from thy page."
8:4|=|Thereon Yahyā answered Yeshu Messiah in Jerusalem: "Thou hast lied to the Jews and deceived the priests. Thou hast cut off their seed from the men and from the women bearing and being pregnant. The sabbath, which Moses made binding, hast thou relaxed in Jerusalem. Thou hast lied unto them with horns and spread abroad disgrace with the shofar."
8:5|=|Thereon Yeshu Messiah answered Yahyā in Jerusalem: "If I have lied to the Jews, may the blazing fire consume me. If I have deceived the priests, a double death will I die. If I have cut off their seed from the men, may I not cross o'er the End-Sea. If I have cut off from the women birth and being pregnant, then is in sooth a judge raised up before me. If I have relaxed the sabbath, may the blazing fire consume me. If I have lied to the Jews, I will tread on thorns and thistles. If I have spread disgrace abroad with horn-blowing, may my eyes then not light on Abathur. So baptize me then with thy baptizing, and utter o'er me the Name thy wont is to utter. If I show myself as thy pupil, I will remember thee then in my writing; if I attest not myself as thy pupil, then wipe out my name from thy page."
8:6|=|Then spake Yahyā to Yeshu Messiah in Jerusalem: "A stammerer becomes not a scholar, a blind man writes no letter. A desolate house mounts not to the height, and a widow becomes not a virgin. Foul water becomes not tasty, and a stone does not with oil soften."
8:7|=|Thereon Yeshu Messiah made answer to Yahyā in Jerusalem: "A stammerer a scholar becomes, a blind man writes a letter. A desolate house mounts unto the height, and a widow becomes a virgin. Foul water becomes tasty, and a stone with oil softens."
8:8|=|Thereon spake Yahyā unto Yeshu Messiah in Jerusalem: "If thou giv'st me illustration for this, thou art [really] a wise Messiah."
8:9|=|Thereon Yeshu Messiah made answer to Yahyā in Jerusalem: "A stammerer a scholar becomes: a child who comes from the bearer, blooms and grows big. Through wages and alms he comes on high; he comes on high through wages and alms, and ascends and beholds the Light's region.
8:10|=|"A blind man who writes a letter: a villain who has become virtuous. He abandoned wantonness and abandoned theft and reached unto faith in almighty Life.
8:11|=|"A desolate house who ascends again to the height: one of position who has become humble. He quitted his palaces and quitted his pride and built a house on the sea[-shore]. A house he built on the sea[-shore], and into it opened two doors, so that he might bring in unto him whoever lay down there in misery,—to him he opened the door and took him within to himself. If he would eat, he laid for him a table with Truth. If he would drink, he mixed for him [wine-]cups [with Truth]. If he would lie down, he spread a bed for him in Truth. If he would depart, he led him forth on the way of Truth. He led him forth on the way of Truth and of faith, and then he ascends and beholds the Light's region.
8:12|=|"A widow who a virgin becomes: a woman who already in youth has been widowed. She kept her shame closed, and sat there till her children were grown. If she passes over, her face does not pale in her husband's presence.
8:13|=|"Foul water that is made tasty: a girl wanton who has got back her honour: she went up a hamlet and she went down a hamlet without taking her veil from her face.
8:14|=|"A stone with oil softens: a heretic who has come down from the mountain. He abandoned magic and sorcery and made confession to almighty Life. He found a fatherless and filled him full and filled full the widow's pockets.
8:15|=|"Therefor baptize me, O Yahyā, with thy baptizing and utter o'er me the Name thy wont is to utter. If I show myself as thy pupil, I will remember thee in my writing; if I attest not myself as thy pupil, then wipe out my name from thy page. Thou wilt for thy sins be haled to account, and I for my sins will be haled to account."
8:16|=|When Yeshu Messiah said this, there came a Letter out of the House of Abathur: "Yahyā, baptize the deceiver in Jordan. Lead him down into the Jordan and baptize him, and lead him up again to the shore, and there set him."
8:17|=|Then Rūhā made herself like to a dove and threw a cross over the Jordan. A cross she threw over the Jordan and made its water to change into various colours. "O Jordan," she says, "thou sanctifiest me and thou sanctifiest my seven sons."
8:18|=|[Then follows what, from its animadversion on Christian institutions and especially on the use of the crucifix, is plainly a later addition. Rūhā is apparently still speaking; she is the Mother of all heresies.]
8:19|=|"The Jordan in which Messiah Paulis was baptized, have I made into a 'trough.' The bread which Messiah Paulis receives, have I made into a 'sacrament.' The drink which Messiah Paulis receives, have I made into a 'supper.' The head-band which Messiah Paulis receives, have I made into a 'priest-hood.' The staff which Messiah Paulis receives, have I made into a 'dung [-stick].'"
8:20|=|[? Gnosis of Life speaks (cp. § 29):]
8:21|=|"Let me warn you, my brothers, let me warn you, my belovèd! Let me warn you, my brothers, against the . . . who are like unto the cross. They lay it on the walls; then stand there and bow down to the block. Let me warn you, my brothers, of the god which the carpenter has joinered together. If the carpenter has joinered together the god, who then has joinered together the carpenter?"
8:22|=|Praisèd be Life, and Life is victorious.
# 8:23: Mead's own remark in the larger type ("For those who are not familiar ..."), with the next heading run on
8:23|-|
# ── chapters 9-12 (pdf 65-74) ──
9:1|=|Yahyā proclaims in the nights, Yōhānā on the Night's evenings.
9:2|=|YAHYĀ proclaims in the nights and speaks: "The [heavenly] wheels and chariots quaked. Sun and Moon weep and the eyes of Rūhā shed tears."
9:3|=|He says: "Yahyā, thou art like to a scorched mountain, which brings forth no grapes in this world. Thou art like to a dried-up stream, on whose banks no plants are raised. Thou hast become a land without a lord, a house without worth. A false prophet hast thou become, who hast left no one to remember thy name. Who will provide thee with provision, who with victuals, and who will follow to the grave after thee?"
# 9:4 a footnote; 9:5 a footnote with the end of 9:3 (joined there)
9:4|-|
9:5|-|
9:6|=|When Yahyā heard this, a tear gathered in his eye; a tear in his eye gathered, and he spake: "It would be pleasant to take a wife, and delightful for me to have children. But only if I take no woman,—and then comes sleep, desire for her seizes me and I neglect my night-prayer. If only desire does not wake in me, and I forget my Lord out of my mind. If only desire does not wake in me, and I neglect my prayer every time."
9:7|=|When Yahyā said this, there came a Letter from the House of Abathur: "Yahyā, take a wife and found a family, and see that thou dost not let this world come to an end. On the night of Monday and on the night of Tuesday go to thy first bedding. On the night of Wednesday and on the night of Thursday devote thyself to thy hallowed praying. On the night of Friday and on the night of Saturday go to thy first bedding. On the night of Sunday and (? yea) on the night of the Day devote thyself to thy hallowed praying. On Sunday take three and leave three, take three and leave three. See that thou dost not let the world come to an end."
9:8|=|Thereon they fashioned for Yahyā a wife out of thee, thou Region of the Faithful. From the first conception were Handan and Sharrath born. From the middle conception were Birhām and R'himath-Haiyē born. From the last conception were Nṣab, Sām, Anhar-Zīwā <and Sharrath> born. These three conceptions took place in thee, thou Ruins, Jerusalem.
9:9|=|Yahyā opened his mouth and spake to Anhar in Jerusalem: "Instruct thy daughter, that she may not perish; and I will enlighten my sons and teach [them], that they may not be hindered." Thereon Anhar opened her mouth and spake to Yahyā in Jerusalem. "I have borne sons in this world," said she to him, "yet have I not given birth to [their] heart in the world. If they let themselves be instructed, then will they ascend to Light's region; if they let not themselves be instructed, then will the blazing fire consume them."
9:10|-|
10:1|=|Yahyā opened his mouth and spake to Anhar in Jerusalem: "If I leave the world, tell me, what wilt thou do after me?"—"I will not eat and will not drink," she answered him, "until I see thee again."—"A lie hast thou spoken, Anhar, and thy word has come forth in deception. If a day comes and a day goes, thou eatest and drinkest and forgettest me out of thy mind. I asked thee rather, by Great Life and by the eve of the Day whose name is dear: If I leave the world, tell me, what wilt thou do after me?"—"I will not wash and I will not comb me," says she to him, "until I see thee again."—"Again hast thou spoken a lie and thy word has come forth in deception. If a month comes and a month goes, thou washest and combest thee and forgettest me out of thy mind. Again did I ask thee, Anhar, by the first bed in which we both lie: If I leave my body, tell me, what wilt thou do after me?"—"I will put on no new garments," she answers him, "until I see thee again."—"Again hast thou spoken a lie, Anhar, and thy word has come forth in deception. If a year comes and a year goes, thou puttest new garments on thee and forgettest me out of thy mind."
10:2|-|
10:3|=|"Why dost thou not tell me all, Yahyā," says she to him; "and how sorely thou bruisest the whole of my body! If thou dost depart, when wilt thou return, that my eyes may fall upon thine?"—"If a woman in labour descends into Sheōl and a bell is hung up for her in the graveyard. If they paint a picture in Sheōl, and she then goes forth and they give a feast in the graveyard. If a bride parades round in Sheōl, and they celebrate marriage in the graveyard. If the wedding-companions borrow in Sheōl, and the paying-back takes place in the graveyard."
10:4|=|Then answered she him: "My lord, how shall it be that a woman in labour . . ." [and so on, repeating the above].
10:5|=|"If thou knowest," he makes answer unto her, "that this does never happen, why dost thou press me with asking: When dost thou return? I go hence and return not. Happy the day when thou dost still see me. If there were a going-away and returning, then would no widow be found in this world. If there were a going-away and returning, then would no fatherless be found in the world. If there were a going-away and returning, then no Nazōræans would be found in the world."
10:6|=|Thereon Anhar opened her mouth and spake to Yahyā in Jerusalem: "I will buy thee for dear gold a brick grave and have a boxing of wood joinered together for thee in the graveyard." But Yahyā opened his mouth and spake to Anhar in Jerusalem: "Why wilt thou buy a brick grave for dear gold and have a boxing of wood joinered for me in the graveyard? Art sure that I am returning, that thou dost say: No dust shall fall on him? Instead of buying a brick grave for dear gold, go rather and share out for me bread. Instead of getting a boxing joinered together, go rather and read for me masses for the departed."
10:7|=|Thereon Anhar opened her mouth and spake to Yahyā in Jerusalem: "Thou dost go hence and forget me, and I shall be cut off in the Sinners' Dwelling."
10:8|=|[But Yahyā answered her:] "If I forget thee, may the Light Dwelling forget me. If I forget thee, may my eyes not fall on Abathur. If I ascend to Life's House, thy wailing will arise in the graveyard."
10:9|=|Praisèd be Life, and Life is victorious.
11:1|=|Yahyā proclaims in the nights, Yōhānā on the Night's evenings.
11:2|=|YAHYĀ proclaims in the nights and speaks: "The [heavenly] wheels and chariots quaked. Earth and Heaven weep and the tears of the Clouds flow down."
11:3|=|"My father," says Yahyā, "was ninety and nine and my mother eighty and eight years old. Out of the basin of Jordan they took me. They bore me up and laid me in the womb of Enishbai. 'Nine months,' said they, 'thou shalt stay in her womb, as do all other children.' No wise woman," said he, "brought me into the world in Judæa, and they have not cut my cord in Jerusalem. They made for me no picture of lies, and for me hung up no bell of deceit. I was born from Enishbai in the region of Jerusalem."
11:4|=|The region of Jerusalem quakes and the wall of the priests rocks. Elizar, the great house, stands there and his body trembles. The Jews gather together, come unto Old Father Zakhriā and they speak to him: "O Old Father Zakhriā, thou art to have a son. Tell us now, what name shall we give him? Shall we give him for name 'Yaqif of Wisdom,' that he may teach the Book in Jerusalem? Or shall we give him for name 'Zatan the Pillar,' so that the Jews may swear by him and commit no deceit?"
11:5|=|When Enishbai heard this, she cried out and she said: "Of all these names which you name, will I not give him one; but the name Yahyā-Yōhānā will I give him, [the name] which Life's self has given unto him."
11:6|=|When the Jews heard this, they were filled with wicked anger against her and said: "What weapon shall we make ready for [a certain] one and his mother, that he be slain by our hand?"
11:7|=|When Anōsh, the treasure, heard this he took the child and brought it to Parwan, the white mountain, to Mount Parwan, on which sucklings and little ones on holy drink are reared up.
11:8|=|[There I remained] until I was two and twenty years old. I learned there the whole of my wisdom and made fully my own the whole of my discourse. They clothed me with vestures of glory and veiled me with cloud-veils. They wound round me a girdle, of [living] water a girdle, which shone beyond measure and glistened. They set me within a cloud, a cloud of splendour, and in the seventh hour of a Sunday they brought me to the Jerusalem region. Then cried a voice in Judæa, a crying proclaimed in Jerusalem. They call out: "What woman had a son, who then was stolen? What woman has made for him a vow and been heedless about it? What woman had a son, who was stolen? Let her come and see after her son."
11:9|=|Who told Battai, who instructed Battai, who told Battai to go and say to Enishbai: "A youth has come to Judæa, a prophet come to Jerusalem. A youth has come to Judæa; his guardian angel stands by him. His mouth is like thee and his lips [like] his father, Old Father Zakhriā. His eyes are like thee and his brows [like] his father, Old Father Zakhriā. His nose is like thee and his hands [like] his father, Old Father Zakhriā."
11:10|=|When Enishbai heard this, she hurried out veil-less. When Old Father Zakhriā saw her thus, he wrote her a bill of divorcement. The Sun down-murmured from heaven and the Moon from its place mid the stars. The Sun opened his mouth and spake to Old Father Zakhriā in Jerusalem: "Old Father Zakhriā, thou great dotard (?), who has grown old and lost his wits, like an Arab whom his kismet has forsaken. A youth has come to Judæa, a prophet come to Jerusalem. A youth has come to Judæa; why dost thou send Enishbai away?"
11:11|=|When the youth saw her alone, he set himself free and fell down from the cloud. He set himself free and fell down from the cloud and kissed the mouth of Enishbai. When Anōsh, the treasure, saw him [do this], he spake unto Yahyā in Jerusalem: "Stands it for thee written in thy book, is it declared unto thee on thy page, to kiss her alone, on the mouth?"—Thereon answered Yahyā and spake unto Anōsh, the treasure, in Jerusalem: "Nine months I abode in her womb, so long as all other children abide there, without any reluctance on her part; therefore is it no charge against me now to kiss her alone, on the mouth. Nay, hail and again hail to the man who repays father and mother in full. A man who recompenses father and mother, has not his like in the world."
11:12|=|When Yahyā said this, Anōsh, the treasure, knew that Yahyā is wise. Thereon Anōsh, the treasure, spake to the Sun in Jerusalem: "Take for me care of the youth, the Man, who is sent by the King. Take for me care of the youth, until we ask for him." Then Anōsh, the treasure, spake to the Moon in Jerusalem: "Take for me care of the youth, the Man, who is sent by the King. Take for me care of the youth, until we ask for him."
12:1|=|Yahyā proclaims in the nights, Yōhānā on the Night's evenings.
12:2|=|YAHYĀ proclaims and speaks: "Stand I not alone? Because of my voice the [heavenly] wheels quake and the chariots capsize. The tempest became silent and settled down in the world's deserts. Sun and Moon wail, and Earth and Heaven mourn."
12:3|=|Messiah opened his mouth and spake to Yahyā in Jerusalem: "I asked thee, Yahyā, by Great Life and by Sunday, whose name is dear. I asked thee Yahyā, by the Way, whereby the Men of piety put to the test go without hindrance. Tell me: To what is the shape of Ṣauriēl's knife like? Tell me: If the soul leaves the body, with what is it clothed, and to what is it like in the vain body? Surely the soul is not possibly like the blood, that it should become heated in the body and come to a stop in it? Surely the soul is not possibly like the wind, that it should fare to the mountains, be lost there and come to a stop? Surely the soul is not possibly like the dew, that it should fall on the fruit and be lost?"
12:4|=|When Messiah said this, Yahyā cries aloud; tears come to him without ceasing, and he speaks: "[God] forbid that the high King of Light should look for lot in deceivers. The soul is not like the blood, that it should become heated in the body and come to a stop. The soul is not like the dew, that it should fall on the fruit and be lost. The soul is not like the wind, that it should fare to the mountains and come to a stop. Firmly developed has the soul been brought into the vain body. If the soul has kept herself perfect, she ascends in a garment of glory.
12:5|=|"Ṣauriēl's knife consists of three flames. When he (Ṣ) drives her (the soul) to hasten, so as to bear her away, he lets loose the three flames against her. One he lets loose against her in the evening, the other at cock-crow; the third lets he loose 'gainst her at the coming-forth of the rays. If the fire begins to be fierce, the soul slips out of the feet and the knees. Out of the feet and the knees slips she, and draws nigh to the hips. Thereon leaves she the hips, reaches the heart, and seeks to keep there her ground. Then falls she into the breast, and it squeezes . . . . . . The eyes, the face and the lips of the man twitch, and the tongue twists hither and thither.
12:6|-|
12:7|=|"Then Ṣauriēl sits on the eyebrows; [he sits] and speaks to her: 'Go hence, O Soul! Why dost thou still watch over the body?'—Then says she to him: 'Thou wilt hale me, Ṣauriēl, out of the body. First show me my vesture [and clothe me therewith]; then hale me out and hence bring me.'—'First bring me thy works and thy wage,' makes he answer to her; 'then will I show thee thy vesture and clothe thee.'—'I knew not, O Ṣauriēl,' says she to him, 'that my time is come, and they then send quickly for me, for doing good works, so that thou mayest bring me my vesture and clothe me therewith.'—Natheless he made answer unto her: 'Has no one yet died before thee and have they not yet carried forth anyone to the graveyard?'—Thereon she says to him: 'Through the power of him who has died before me, and through the power of him whom they have carried forth to the graveyard . . . . . . .
12:8|=|"'[The women] who wept ran hither and thither and [the men] who wailed ran hither and thither, as long as the body lay there before them. When the soul leaves the body, four go forth to the graveyard. [The women] who wept ran hither and thither, the men who wailed ran hither and thither; and they ran hither and thither crying, until they lowered it into the pit. When they had lowered the vain body and covered it over [sc. with earth], then the women ceased from their death-wail. They filled up the pit, and the men went away. . . . . . . In haste left they the body and grave and went away; they took hold of cup and ate bread and forgot the vain body.—Now, an thou wilt, Ṣauriēl, let me stay here still two days. Then will I sell the whole of my goods and share out among my sons, and will take my vesture with me, the robe that ascends to Light's region.'
12:9|=|"Natheless Ṣauriēl returned answer unto her: 'Is there a child that has left the womb of its mother, and that they shall have brought back again into its mother, that I should leave thee in the Wicked Ones' Dwelling, so that thou mayest see after a sharing among thy sons? I will lead thee hence and put the robe of darkness upon [thee], for that thou hast not let thyself be warnèd in this world, and hast not loved thy way to Light's region. Therefore shalt thou be put in ward in the House of the Wicked, till Heaven and Earth pass away.'"
12:10|=|And praisèd be Life.
# ── chapters 13-17 (pdf 75-83) ──
13:2|=|MIRYAI am I, of the Kings of Babel a daughter, a daughter of Jerusalem's mighty rulers. They have given me birth; the priests brought me up. In the fold of their robe they carried me up into the dark house, into the temple. Adonai laid a charge on my hands and on my two arms: I must scour and cleanse the house [that is] without firmness. There is naught therein for supporting the poor, naught to revive the tormented souls.
13:3|=|My father went to the house of the people, my mother went to the temple. My father went out and said to me, and my mother went out and charged me: "Miryai, close thy inner doors and bolt the bar. See that thou goest not forth into the main streets and that the suns of my Lord fall not upon thee."
13:4|=|But I, Miryai, listened not to what my mother did tell me, and hearkened not with the ear to what my father did charge me. I opened the inner doors, and the outer let I stand open. Out went I into the main streets and the suns of my Lord fell upon me. To the house of the people would I not go, but my way bore me unto the temple [sc. of the Mandæans]. I went and I found my brothers and sisters, how they stand and carry on proclamations. My brothers carry on proclamations and my sisters throw out explanations. With the voice of their proclamations and with the voice of their explanations I became drowsy and laid me down on the spot. My brothers went forth and did not wake me, and my sisters withdrew and roused me not. But thou, my sister in Truth, dost rouse me from sleep and dost say: "Arise, arise, Miryai, before the day breaks and the cock lets crow his morn-call, before the sun shines and his glory rises over the worlds, before the priests and the priests' sons go forth and sit them down in the shade of the Ruins—Jerusalem, before thy father comes and brings upset upon thee such as thou never hast had."
13:6|=|Early, day began to dawn, early the cock let crow his call, early the sun shone and his glory rose over the worlds. The priests and priests' sons went out and sat them down in the shade of the Ruins—Jerusalem. Then came my bodily father and brought on me upset such as I never have had. He spake:
13:7|=|"Where hast come from, thou debauched trough, whom [? locks] and bars [cannot keep in]? Where hast thou come from? Woe [unto thee], thou bitch in heat, who [? mindest] not [door-]pins and lockings! Where hast thou come from? Woe, woe [unto thee], thou bit of coarse stuff that has been patched on my robe!"
13:8|=|"If I am a debauched trough, I will burst thy [boltings] and bars. If I am a bitch in heat, I will draw back the pins and the lockings. If I am a bit of coarse stuff that has been patched on thy robe, then out of thy robe cut and rip me."
13:9|=|Thereon he cried: "Come (pl.), look on Miryai, who has left Jewry and gone to make love with her lord. Come, look on Miryai, who has left off coloured raiment and gone to make love with her lord. She forsook gold and silver and went to make love with her lord. She forsook the phylacteries and went to make love with the man with the head-band."
14:2|=|AT the door of the house of the people her mother came upon Miryai. Her mother came upon Miryai and put question to her: "Whence com'st thou, my daughter, Miryai, whose face gathers roses? Roses gathers thy face and of sleep are thy eyes full. Full of sleep are thy eyes, and upon thy forehead lies slumber."
14:3|=|Thereon she made answer: "It is two,—three days to-day that my brothers sat down in the house of my Father. In my Father's house sat down my brothers and let wonderful proclamations be heard. Because of the voice and the ringing of the proclamation of the treasures, my brothers, there comes no sleep over my eyes. Sleep comes not over my eyes, nor slumber upon my forehead."
14:4|=|"Hast thou not heard, Miryai, my daughter, what the Jews are saying about thee? The Jews are saying: Thy daughter has fallen in love with a man. She has gotten hate against Jewry and love for Nazoræanity. Hate has she gotten against the house of the people and love for the door of the temple (sc. of the MM.). Hate has she gotten against the phylacteries and love for the flaunting wreaths. Work does she on Sabbath; on Sunday she keeps her hands still. Miryai has cast aside straightway the Law that the Seven have laid [upon us]."
15:2|=|MIRYAI am I, a vine, a tree, who stands at the mouth of Euphrates (Frash). The tree's leaves are precious stones, the tree's fruits pearls. The vine-tree's foliage is glory, its shoots precious light. Among the trees its scent it diffuses, and it spreads over all the worlds. The birds of the air scented it; a flock settled down on the tree. A flock on it down-settled, and they would build their nest there. They flutter about in it and settle not down in it firmly. Of its foliage they eat . . from its inner part they drink wine. They eat what is not to be cast away, and drink what was not wine.
15:3|=|While the birds sat on the vine, winds and tempests broke loose. They shook the good birdlets awake, they smote 'gainst the tree; on all sides they scattered the leaves of the vine-tree and scared the birds out of their place. Many a bird there was who flew not away, but held on fast with claws and with wings, till the winds and the tempests were over. Many again held not on fast and were hurried away . . . . Woe unto those who did not hold fast, but were dashed from the tree and flew off. How fair is the tree of Life and fair the birds who dwell on it!
15:5|=|As the birds sit there and chirp and would be a-building their nest, as the birds sit on the vine, an eagle wheeled and flew hither. A white eagle-bird came, looked down and caught sight of the birds. Round wheeled he, sped down on them with his wings, and came and sat on the tree. In converse with him joined the birds, and said to him:
15:6|=|"By thy Life, Eagle! On this tree were we birds without number.—But there broke loose against them the winds, and on the tree came raging tempests. They shook them off from the tree, so that they tore their wings from them [nearly]. Many a one held fast, whom the winds and tempests could not tear away; but many a one flew off at top speed.—We speak to thee, therefore, O Eagle, we ask thee respecting the birds, because thou art sharp of sight and dost see all in this world: What have the winds and the tempests done with those birds, our brothers? What spyest thou out (?) over them?"
15:7|=|Then made he answer unto them: "You had better not to have known, my brothers, what has become of those birds. Slingshots drove them far from me; their wings broke; torn off were they, broken off; they went hence and relied on the bird-catchers. The harrier and hawk wheeled round them, tore pieces out of their flesh and fed on those who were fat. Woe to those who fell prey to the water, if there was no portion for them at the crossing. Well for you, ye birds, who hold fast to this vine [here]; you became a companionship of Miryai, the vine, who stands at the mouth of Euphrates. See and satisfy yourselves, ye birds, that I have come to you. I have come to my brothers to be a support for them in this world. I have come to heal Miryai, [come] to bring water to the good, beloved plants, to the vines, who stand at the mouth of Euphrates. In a white pail I draw water and bring it to my plants. I bear and I hold [it] on the arms of glory which are my own. I bear and I hold [it] and give [them] to drink. Well for him who has drunk of my water. He drinks, finds healing and confirmation, and grows to double [his stature]. The vines who drank water, brought forth good fruit. Their leaves turned on high and made a brave show. The branches which drank no water, brought forth bitter herbs and wormwood (?). Woe to those who have not gone forward upon the Way; woe to those who have not passed on by the way-stone! They hated Life's Treasure-House, Miryai, the dear Truth.
15:8|=|"My brothers, hold fast, be a companionship of Miryai. I will look round in the world, let Life's call sound forth and rouse the sleeping and wake [them]."
15:9|=|The eagle flew off from the tree; he wheeled round and instructed his friends. He speaks to them: "Give ear to me, my brothers! Stay fast and endure persecution. Be a companionship to Miryai. Woe to the Jews, who were a persecution for Miryai! Woe to Elizar, the great house, the pillar that props the temple! Woe to Zatan, the pillar, who has witnessed lies against Miryai!"
16:1|=|ALL the Jews gathered together, the teachers, the great and the little; they came [together] and spake of Miryai:
16:2|=|"She ran away from the priests, fell in love with a man, and they took hold of each other's hands. Hold of each other's hands they took, went forth and settled at the mouth of Euphrates. We will slay them and make Miryai scorned in Jerusalem. A stake will we set up for the man who has ruined Miryai and led her away. There shall be no day in the world when a stranger enters Jerusalem."
16:3|=|They split open their fellings and catch the doves in Jerusalem.
17:1|=|ALL the Jews gathered together and followed after Miryai. They went and found that a throne was set up for Miryai on the bank of Euphrates. A white standard was for her unfurled and a book stood upright on her lap. She reads in the Books of Truth and rouses all worlds from their sleep. She holds in her hand the staff of Life's water; the girdle is bound round her loins. Miryai in humbleness prays and proclaims with wondrous voice. The fishes gather out of the sea, the birds from the mouth of Euphrates. They come to hear Miryai's voice, and no more long to lie down to sleep. They breathe in the sweet scent around her and forget the world.
17:2|=|When the Jews saw this, they stood up before her. They felt shamed, doubled their fists, smote on the fore-court of their breast and lamented. The mother of Miryai spake, and tears streamed into her bosom.
17:3|=|"Look on me, Miryai, my daughter," says she unto her; "look on me who am thy mother! My daughter art thou and the daughter of all of the priests. Thy head is the great chief of the temple. Rememberest thou not, Miryai, that the Torah lay on thy lap? Thou didst open it, read therein and knewest what stands in it. The outer keys lay in thy hands, and the inner thou didst put in chains. All the priests and priests' sons came and kissed thy hand. For whom thou wouldst, thou didst open the door; whom thou wouldst not, must turn and go back to his seat. A thousand stand there and two thousand sit there. They submit themselves to thee, as a eunuch-made slave, and they give ear to thy word in Jerusalem. Why didst thou forget thy brothers and thy heart abandon the priests? Lo, the brides weep in Judæa, the women and men in Jerusalem. Their beloved gold have they cast from them, and they give themselves up to wailing and mourning for thee. They say: 'We will make away with our goods, until Miryai returns. Gold forge we [? no longer], and cast away fair raiments of silk and bracelets (?).' They stand on the roofs and look out, that they may see thee again in Jerusalem. For thee they make vows, if thou comest to me and we go hence. My daughter, arise, come back to thy dwelling-place, the city Jerusalem. Come, light up thy lamps, which have been put out from the day when thou withdrewest thyself. Have no longing after this man, who has prisoned thee and taken thee off. Leave the man, who is not of thy dwelling-place, alone by himself in the world. Let him not say: I have gone and carried off Miryai from her place. Come, teach the children, so that they may learn. Lay the Torah in thy lap and let us hear thy voice as it used to be. From the moment and the day when thou didst detach the dough has it been covered up . . . . . . ."
17:4|=|When Miryai heard this from her mother, she laughed and rejoiced in her mind. "It surely could not be the Jews," says she unto her, "the infamous, worthless priests! It surely would not be the Jews who stand there and bow down to a brick-grave! They shall be buried in the Darkness.
17:5|=|"Go, go," says she unto them, "ye fools, ye abortions, ye who were not of the world. I am no woman who is stripped for wantoning; and it is not that I have fallen in love with a man. Stripped am I not for returning to you and for again seeing you, doming of blasphemy. Go, go hence from me, ye who have witnessed falsehood and lying against me. Against me ye witnessed wantonness and thieving, and held me up as ye are yourselves. Blessed be the Man who freed me from my fetters and planted my feet here. No wantonness have I committed with him and attempted no theft in the world. Instead of the witness ye have witnessed against me, there came to me prayer and praise-giving."
17:6|=|As the priests stand there and speak with Miryai at the mouth of Euphrates, there came a pure eagle-bird, whose wings are the fulness of worlds. He flew down on the Jews, dashed at them with his wings, bound them and sank them down unto the water's bottom, deeper [down] than the foul-smelling mud. He sank them deeper down than the blazing [water], that is inside the dark water. He sank their ships down to the blazing water's bottom. He destroyed the temple and laid fire to Jerusalem.
17:8|=|He descended unto her (Miryai), folded before her his wings, settled down by her, narrated and proclaimed to her; and they held out the loved hand of Truth to each other. He embraced her in potent embracing, forced her down and set her on the throne.
17:9|=|"Miryai," he speaks to her, "with favour look upon me, remember me in the Life's presence. I am thy Good Messenger, the Man, who gives ear to thy discourse. I beseech thee for the high Truth, the Truth which the Jordans have chosen."
17:10|=|"O Good Treasure," she makes answer unto him, "Treasure whom Life has sent! Thy glory and thy light has risen upon us, and thy honour is approved in Light's region. Everyone who gives ear to thy voice, will be in the pure region included. In Life's Treasury will he be included and thy rays will rise [over him] twofold. For everyone who gives not ear to thy voice, waking and sleep will be wiped out. Let him belong to the Jews, to the slaves and all of the priests, the sons of the Harlot. I and thou will circle aloft and victorious mount to Light's region."
17:12|-|
# ── chapters 18-21 (pdf 84-93) ──
18:2|the inner and the...|the inner... and the...
18:3|=|I see the fish in (? on) the dike. I pressed forward on the way with a... that was not of iron. I covered (?) the... which was for us an obstruction. Aside did I push the swimmers who hinder Life's way. On my head I set up a... in whose shadow the fish sit. The fisher-trident which I have in my hand, is instead a margnā select, a staff of pure water, at whose sight tremble the fishers.
18:4|I come ina... slow,|I come in a..., in slow,
18:4|Andsh|Anōsh
18:6|uproar(?) of|uproar (?) of
18:6|eat fish,' and|eat fish, and
18:7|thy bell,' a curse|thy bell, a curse
18:8|(? Andsh)|(? Anōsh)
18:8|the squbra,' that|the squbrā, that
18:8|great stdmd,' and|great sidmā, and
18:8|into my squbra. A true squbra is|into my squbrā. A true squbrā is
18:9|his sgubra@ not like our squbra.|his squbrā not like our squbrā.
18:10|intothe....|into the....
18:11|lends not... (2).|lends not... (?).
18:11|hang them up,' cut|hang them up, cut
18:11|baskets(?)|baskets (?)
18:12|=|I spake to those who eat the... of the fish whose name is eel. They eat the eel and the..., which stands upright on its forefeet. They eat the...... I bound them in the marshes of Deception, and they were caught and were tied up. Water from the Ulai they drink not and know not the way to the Kshash river. I bound them fast in their ships, and threw out my ropes to the good ones. To them I speak: "Draw your boat up here, so that it runs not into the dike."
18:13|that is it.|that is in it.
18:13|Hat, and the crumbs|Eat, and the crumbs
18:14|crown of ether|crown of æther
19:3|to the shekinahs and|to the shekīnahs and
19:3|(sc. the shekinahs)|(sc. the shekīnahs)
# 20:2-20:6 are one printed paragraph (pp. 89-90)
20:2|=|THE Fisher clad him with vestures of glory, and an axe hung from his shoulder...... and commotion of mischief, and a bell is not on the handle. When the fishers caught sight of the Fisher, they came and gathered around him. "Thou art," say they unto him, "a... Fisher, thou who hast caught no fish of the marsh. Thou hast not seen the...... in which the fish gather...... We will make thee familiar with the fishers; be our great partner and take a share as we [do]. Grant us a share in thy ship, and take thou a share in our ship. A bargain! Take from us as partner and grant us a share in thy ship. Grant us a share and we will give thee a share in what we possess. Join thy ship with ours and clothe thee in black as we [do], so that, if thou holdest thy lantern on high, thou mayst find something, that the fish may not see thy glory and thy ship may take in fish. If thou dost give ear (to us), thou shalt catch fish, throw them into thy ship and do business. If thou givest no ear to our discourse, thou shalt eat salt; but if thou doest our works, thou shalt eat oil and honey. Thou stirrest a broth, thou fillest a bowl and sharest it with all of the fishers. We appoint thee as head over all of us. The fishers gather together beside thee, the first follow behind thee; they will be thy slaves, and thou takest three shares of what falls to our share. Our father shall be thy servant and we will call ourselves thy bondsmen. Our mother shall sit on thy couch (?) and net nets, she shall be thy maid-servant and knit for thee yarns of all kinds. She shall space out the floats of cedar and put the lead-sinkers into the meshes,—meshes, meshes which are then more heavy than all of the world. She shall divide the water by means of the yarns, and when the fish run into them they shall be stopped. Then they know not the way that they seek, and have no wit to turn back to their way. Like walls that collapse, they (the nets) come and fall on the good. They do not let the fish rise, nor turn their face to the boulders. They make them sink deep under the mud and shut them into...... They collect them into heaps and shake them (?) out of the...... There is there a......, into which the fish dash and are stopped. On the... of the... wattle-work is set up between two machines. Nets are laid down and......, which are filled with bad dates as bait, which cause them to eat death. Woe to the fish who is blinded by them, whose eye sees not the Light. Wise are the fish who know them. They pass by all of the baits. [The others] repair thither and..., and the nets will be for them there a lodging. One of a thousand sees it and of two thousand two see it. Its... is closed, and a bell is hung on its side-door,—a bell that is forged in mischief and catches the whole of the world. There, is the water mingled with fennel...... the pegs (?) of death. Woe to the fish who fall into them."
20:3|-|
20:4|-|
20:5|-|
20:6|-|
20:7|circle(?)|circle (?)
20:8|coloured' and|coloured and
20:8|They(? the nets)|They (? the nets)
20:8|theravens|the ravens
20:8|Accurséd be ye|Accursèd be ye
20:8|accurséd your nest|accursèd your nest
20:8|Sirma,' whose|Sirmā, whose
20:8|hungry Safna,|hungry Safnā,
20:8|in this world.' Woe|in this world. Woe
20:8|foul-smelling Sagia,|foul-smelling Sagiā,
20:8|Arbana...,|Arbānā...,
20:8|ring(?)|ring (?)
20:8|tax-gatherers.'|tax-gatherers.
20:8|Life's shekinah|Life's shekīnah
# 21:2-21:3, 21:5-21:10 and 21:11-21:12 are each one printed paragraph
21:2|=|'TIS the voice of the Pure Fisher who calls and instructs the fish of the sea in the shallows. He speaks to them: "Raise your... up, on the surface of the water stand upright; then will your force be double as great. Guard yourselves from the fishers who catch the fish and beat on the Jordan. Shilmai and Nidbai curse them, and they depart and settle themselves down behind me a mile off. The fish curse their casting-net...... in their place."
21:3|-|
21:4|our ship, thy... not.|our ship, and thy... is not.
21:5|=|The fishers see him, become scarlet for shame and remain standing in their places. They say to him: "Whence comes it that thou dost fish without finding? Thy ship is not like our ship; it shines by night like the sun. Thy ship is perfected in æther, and wondrous standards are unfurled above it. Our ship sails along in the water, but thy ship between the waters. Our reeds (? rods) grumble at one another and break into pieces. Among them is the fish-trident of wrath, on which... and...... are not. Thy......, O Fisher, is such that when the fish see it, they take themselves off. We have not yet seen any fishers which are like unto thee. The wind wafts thy ship on, the mast...... for the fisher and a rudder that gleams in the water-shallows. On thy cast-net is no cord, and they have not laid...... round it. There are no...... in it, which are a cunning device against the fish of the...... Thou keepest thy yarn...... and hast no clapper and no hatchet. Thy yarn (=net) fishes not in the water and is not coloured for catching fish."
21:6|-|
21:7|-|
21:8|-|
21:9|-|
21:10|-|
21:11|=|When the fishers thus spake, the Fisher made answer unto them: "Have done, ye fishers and fishers' sons; off, get you gone from me! Off, go up to your village, the Ruins, Jerusalem. Ask about me of your father, who knows me, ask of your mother, who is my maid-servant. Say to him: There is a Fisher in the boat, in which are four.... [There is] a rudder, and it stands there, and a mast...... and redemptions. They lay waste the land of Jerusalem."
21:12|-|
# 21:15 Mead's own remark ("Other pieces set forth ..."); 21:16 a footnote run into it
21:15|-|
21:16|-|
# ── chapters 22-27 (pdf 94-109) ──
22:4|=|When then, I entered the house, I mounted up to the highest place [in it], and I call to my sheep. To the sheep in my care do I call. I pipe to them; I get them to hear, so that they come unto me. To them I pipe on my pipe, and beat on my tabour (?), [leading them] to the water. I call to them: "My little sheep, little sheep, come! Rise up at my call! Come, rise at my call; then will you 'scape the cloud-dragons. Come, come unto me! I am a shepherd whose boat is soon coming. My boat of glory is coming; and I come with it, and bring my sheep and lambs in aboard it. Every one who gives ear to my call and heed gives unto my voice, and who turns his gaze unto me, of him take I hold with my hands and bring him unto me inboard my boat." But every lamb, male and female, that suffered himself to be caught, the water-whirl carried away, the greedy water did swallow. Whoever gave no ear to my call, sank under. To the highest part of the vessel I went. The bows stand up with the bow-post. I say: How woeful am I for my sheep who because of the mud have sunk under. The water-whirl sank them away from my reach, the swirling whirl of the water. How grieved am I for the rams whose fleece on their sides has dragged them down into the deep. How grieved am I for the lambkins whose bellies have not [yet] been filled full of milk. Of a thousand, one I recovered; of a whole generation I found again two. Happy is he who [stood up?] in the water, and in whose ears no water has entered. Happy the great rams who have stamped with their feet. Happy is he who has escaped from the Seven and Twelve, the sheep-stealers. Happy is he who has not couched down, has not lain down, has not loved to sleep deeply. Happy is he who in this defective age of Bishlom has stayed whole. Happy are they who free themselves from the snares of Rūhā (the Mother World-Spirit), from the filth and the shame and the bondage that have no end. My chosen! whoever shall live at the end of this age of Nirig (Mars), for him let his own conscience be a support. He will come and mount up to the Radiant Dwelling, to the region whose sun never sets, and whose light-lamps never darken.
27:2|=|A POOR MAN am I, who comes out of the [celestial] Fruits,\na Stranger to the world, who comes out of the Distance.\nA Poor man am I, to whom Great Life gave ear,\na Stranger to this world, whom the Light-treasures made world-strange.\nThey brought me out of the abode of the good ones;\nah me! in the wicked ones' dwelling they made me to dwell.\nAh me! they made me to dwell in the wicked ones' dwelling,\nwhich is filled full of nothing but evil.\nIt is filled full of nothing but evil,\nfilled full of the fire which consumes.\nI would not and will not\ndwell in the dwelling of naughtness.\nWith my power and with my enlightening\nI dwelt in the dwelling of naughtness.\nWith my enlightening and my praise-giving\nI kept myself stranger to this world.\nI stood among them\nas a child who has not a father,\nAs a child who has not a father,\nas a fruit who has not a tender.\nI hear the voice of the Seven,\nwho whisper in secret and say:\n"Whence is this Stranger man,\nwhose discourse is not like to our discourse?\nI listened not to their discourse;\nthen were they full of wicked anger against me.\nLife, who gave ear to my call,\na Messenger sent forth to meet me.\nHe sent me a gentle Treasure,\nan armoured, well-armoured Man.\nWith his pure voice he makes proclamation,\nas the Treasures make in the House of Perfection.\nHe speaks:\n"Poor one, from anguish and fear be thou free!\nSay not: I stand here alone.\nFor thy sake, O Poor,\nthis firmament was outspread,\nWas this firmament spread out,\nand stars were pictured upon it.\nFor thy sake, O Poor,\nthis firm land came into existence,\nCame into existence this firm land,\nthe condensing took form, fell into the water.\nFor thy sake came the sun,\nfor thy sake the moon was revealèd.\nFor thy sake, O Poor, came the Seven,\nand the Twelve are hither descended.\nThou Poor one! On thy right rests glory,\non thy left rest [light-] lamps.\nHold steadfast in thy security,\nuntil thy measure has been completed.\nWhen thy measure has been completed,\nI will myself come to thee.\nI will bring thee vestures of glory,\nso that the worlds will long for them, desireful.\nI will bring thee a pure, excellent head-dress,\nabundant in infinite light.\nI will set thee free from the wicked,\nfrom the sinners will I deliver thee.\nI will make thee dwell in thy shekīnah\nfree thee into the region unsullied."\nI hear the voice of the Seven,\nwho whisper in secret and speak:\n"Blessed is he who is to the Poor one a father,\nwho is unto the Fruit a tender.\nHail to him whom Great Life knows,\nwoe to him whom Great Life knows not."\nHail to him whom Great Life knew,\nwho has kept himself stranger to this world,\nThe world of the defect,\nin which the Planets are seated.\nThey sit on thrones of rebellion\nand drill their works with the scourge.\nFor gold and for silver are they disquiet,\nand strife they cast into the world.\nDisquiet are they and therein cast strife;\ntherefore will they go hence and seethe in the fire.\nThe wicked shall seethe, and their pomp\nshall vanish and come to an end.\nBut I with my offspring and kindred\nshall ascend and see the Light's region,\nThe region whose sun never sets,\nand whose light-lamps never darken—\nThat region, the state [of the Blessed],\nwhereto your souls are called and invited.
27:3|souls, and the souls|souls,\nand the souls
22:2|water.' I bear|water. I bear
22:2|Radiant,' things|Radiant, things
22:2|break in upon A thief|break in upon us. A thief
22:2|knife' they|knife they
22:3|hour.' Seas|hour. Seas
23:2|speaks: "|speaks:
23:3|=|"Come, be for me a loving shepherd and watch me a thousand out of ten thousand."—
23:4|=|"So then will I be a loving shepherd for thee and watch thee a thousand out of ten thousand. But how full is the world of vileness and sown full of thorns and of thistles!"—
23:5|Come, be for me a loving shepherd and watch me thousand|"Come, be for me a loving shepherd and watch me a thousand
23:5|ten thousand. "—"|ten thousand."—
23:6|T will then be|"I will then be
23:6|him? "—"|him?"—
23:7|Natheless|"Natheless
23:7|idols.......' Come, be for a loving shepherd and watch me a thousand out of ten thousand.' "—"|idols. . . . . . . Come, be for me a loving shepherd and watch me a thousand out of ten thousand."—
23:7|pen-demon.' Let|pen-demon. Let
23:8|=|"So will I then be for thee a loving shepherd and watch thee a thousand out of ten thousand. I will watch a thousand of thousands, yea of ten thousand those who adore him."
23:9|=|"But some of them wander from me. I went up into high mountains and went down into deep valleys. I went and found him where he can crop nothing. Of each single sheep I took hold with my right hand and on the scale did I lay him. A thousand among ten thousand have the [right] weight."
24:2|Simath-Haiyé|Sīmath-Haiyē
24:3|shekinahs|shekīnahs
24:3|Aether.|Æther.
24:5|=|The Treasury am I, Life's Treasury—I who as adornment settled down on the King of the Splendour, so that he shone in his mind, that he became bright and shining, and his form glittered more than the [light-] worlds. As I (lit. it) gave light and enlightenment unto the treasures and to the shekīnahs [e'en] in the Æther, the King laid me as vesture round Nᵉṣab the Radiant. Nᵉṣab the Radiant then took me, brought me and laid me as vesture o'er Jordan. As vesture o'er Jordan he laid me, through whom the treasures shine beyond measure.
24:6|-|
24:7|are blind see not|are blind and see not
24:8|shekinahs|shekīnahs
24:11|(The Treasury]|[The Treasury]
24:11|for the Nazoreans|for the Nazōræans
24:11|for the Nazoreeans|for the Nazōræans
24:11|Yawar.' Life's|Yawar. Life's
24:12|End-Sea." '|End-Sea."
25:2|To you I say|TO you I say
25:3|=|The good sit there and are in search; and all who are understanding let themselves be instructed. The good speak, take counsel together and say: "Who will come, who tell me, who will set [it] forth for me, who give me instruction? Who will come, who will tell me whether there was one King or two [in the beginning]?" The good speak and let themselves be instructed.
25:4|Two Kings were there|"Two Kings were there
25:4|one another. ""|one another."
25:5|Who will come, who tell me what|"Who will come, who tell me what
25:5|soul then? ""|soul then?"
25:6|When the soul still sat in the Bowl,' she|"When the soul still sat in the Bowl, she
25:6|forehead' were|forehead were
25:6|an ether-crown|an æther-crown
25:6|light-rays(?)|light-rays (?)
25:7|From the day|"From the day
25:7|rebels. "|rebels.
25:8|They brought living|"They brought living
25:8|body cast it. "|body cast it.
25:9|Out of fire and of water was the one|"Out of fire and of water was the one
25:9|anvil.' Out|anvil. Out
25:9|corporeal Adam. "|corporeal Adam.
25:10|They fashioned|"They fashioned
25:10|lay there,' awoke|lay there, awoke
25:10|lamenting. ""|lamenting."
25:11|Thereon the Envoy|"Thereon the Envoy
25:11|All' were|All were
25:11|victorious. "|victorious."
25:12|after thee' and|after thee and
25:14|praiséd|praisèd
26:1|From the Light-region|FROM the Light-region
26:1|Nazoreeans|Nazōræans
26:6|finds no firm|finds no firm ground.
26:7|-|
26:11|idols:and|idols and
26:12|You will be haled to|You will be haled to account 'fore the judge who judges all worlds. He judges each one according to his works and his merit.
26:13|-|
26:14|for 'in the world|for in the world
27:4|is 'the Man who has come hither,'|is the Man who has come hither.
# ── second pass (after the fresh sample): the print's marks of omission kept as printed everywhere: spaced points
# ". . ." counted on the page, and the asterisks that stand for lost words inside a paragraph ──
2:4|may those ascend The house|may those ascend * * * * * * The house
6:3|the æons * * * by the Letter|the æons * * * * * * * * * * * * by the Letter
7:2|on high in peace."|on high in peace." * * *
18:2|the inner... and the... I fathom|the inner . . . and the . . . I fathom
18:3|with a... that|with a . . . that
18:3|covered (?) the... which|covered (?) the . . . which
18:3|set up a... in whose|set up a . . . in whose
18:4|in a..., in slow|in a . . . , in slow
18:7|no salt... hast|no salt . . . hast
18:7|of the... of men|of the . . . of men
18:8|Bring me my..., hand|Bring me my . . . , hand
18:8|take from him and will|take from him * * * and will
18:10|divided.... He cast|divided . . . . He cast
18:10|into the.... He tied|into the . . . . He tied
18:11|lends not... (?)|lends not . . . (?)
18:11|broke up their ships. I burnt|broke up their ships * * * * . I burnt
18:11|and the... which holds|and the . . . which holds
18:11|The nets......, and|The nets . . . . . ., and
18:11|do not cut off and stand|do not cut off * * * * * * and stand
18:11|take not... and aloe|take not . . . and aloe
18:12|eat the... of the fish|eat the . . . of the fish
18:12|and the..., which|and the . . . , which
18:12|eat the...... I bound|eat the . . . . . . . . . . . . . I bound
18:14|If ye... come|If ye . . . come
19:4|and a... is not|and a . . . is not
20:2|his shoulder...... and commotion|his shoulder . . . . . . and commotion
20:2|"a... Fisher|"a . . . Fisher
20:2|not seen the...... in which|not seen the . . . . . . in which
20:2|fish gather...... We will|fish gather . . . . . . . . . . . . . We will
20:2|shut them into...... They collect|shut them into . . . . . . . . . . . . . They collect
20:2|out of the...... There is there a......, into|out of the . . . . . . . There is there a . . . . . . , into
20:2|On the... of the... wattle-work|On the . . . of the . . . wattle-work
20:2|laid down and......, which|laid down and . . . . . . , which
20:2|thither and..., and the nets|thither and . . . , and the nets
20:2|Its... is closed|Its . . . is closed
20:2|with fennel...... the pegs|with fennel . . . . . . . . . . . . the pegs
20:7|reeds swish..., and|reeds swish . . ., and
20:8|to your... and go|to your . . . and go
20:8|after the... of Deception|after the . . . of Deception
20:8|divide not the water, that|divide not the water * * * * * *, that
20:8|Arbānā..., thou|Arbānā . . ., thou
21:2|Raise your... up|Raise your . . . up
21:2|casting-net...... in their|casting-net . . . . . . in their
21:4|and thy... is not. Thy ship|and thy . . . is not * * * * * *. Thy ship
21:5|on which... and...... are not. Thy......, O Fisher|on which . . . and . . . . . . are not. Thy . . . . . . , O Fisher
21:5|the mast...... for the|the mast . . . . . . for the
21:5|not laid...... round it. There are no...... in it|not laid . . . . . . round it. There are no . . . . . . in it
21:5|fish of the...... Thou keepest thy yarn...... and hast|fish of the . . . . . . . Thou keepest thy yarn . . . . . . and hast
21:11|are four.... [There is]|are four . . . . [There is]
21:11|a mast...... and redemptions|a mast . . . . . . . . . . . . and redemptions
# the print's own mid-line hyphen (p. 78)
15:2|mouth of Euphrates (Frash)|mouth of Eu-phrates (Frash)
`;
/** Paragraphs whose double quotation marks the print itself leaves unbalanced (a speech running on into the next paragraph). */
const MEAD_ODD = ["1:5", "2:3", "3:3", "4:5", "6:8", "8:9", "8:10", "8:11", "8:12", "8:13", "8:14", "12:4", "12:5", "12:7", "12:8", "15:7", "17:4", "20:8", "25:6", "25:7", "25:8", "25:9", "27:2"];

async function mead() {
  const pages = djvuLines(await iaXml(MEAD_BASE.id, MEAD_BASE.xml));
  const first = pages.findIndex((ls) => ls.some((l) => MEAD_PIECES[0][1].test(l.t)));
  const last = pages.findIndex((ls, i) => i > first && ls.some((l) => /^THE SLAVONIC JOSEPHUS/.test(l.t)));
  if (first < 0 || last < first) throw new Error(`mead: bounds ${first} ${last}`);
  const caps = (t: string) => {
    const L = t.replace(/[^A-Za-z]/g, "");
    return L.length > 5 && L.replace(/[^A-Z]/g, "").length / L.length > 0.75;
  };
  // the spacing of the translation's lines (the notes are set closer, Mead's own remarks wider)
  const gaps = pages.slice(first, last + 1).flatMap((ls) => ls.slice(1).map((l, k) => l.top - ls[k].top));
  const step = median(gaps.filter((d) => d > 54 && d < 75));
  const NOTE = /^[^\w\s]{0,2}\s?(?:[\d*°¹²³⁴⁵⁶⁷⁸⁹†‡§¢®©$>]{1,2}[ .]|(?:Sc|Se|Cp|Op|Lit)\. |Presumably |That is,? )/;
  type P = { lines: DLine[]; head: boolean };
  const paras: P[] = [];
  let piece = -1;
  for (let p = first; p <= last; p++) {
    let ls = pages[p]
      .slice()
      .sort((a, b) => a.top - b.top)
      .filter((l, k) => /[A-Za-z]{3}/.test(l.t) || (k === 0 && /\d/.test(l.t))); // (note figures set apart, rows of asterisks and specks out)
    // the page number (with a stray mark) at the head, a signature at the foot
    while (ls.length && ls[0].t.replace(/[^A-Za-z]/g, "").length <= 2 && ls[0].t.length < 8) ls = ls.slice(1);
    while (ls.length && ls.at(-1)!.t.replace(/[^A-Za-z]/g, "").length <= 1 && ls.at(-1)!.t.length < 4) ls = ls.slice(0, -1);
    if (p === last) ls = ls.slice(0, ls.findIndex((l) => /^THE SLAVONIC JOSEPHUS/.test(l.t)));
    if (p === first) ls = ls.slice(ls.findIndex((l) => MEAD_PIECES[0][1].test(l.t)));
    // footnotes: the first line from which the lines are set closer (two gaps under three-quarters of the text's
    // spacing), or a last line on its own that starts with a note mark
    for (let k = 1; k < ls.length; k++) {
      const rest = ls.slice(k);
      const rg = rest.slice(1, 3).map((l, j) => l.top - rest[j].top).filter((d) => d > 15);
      const close = rg.length > 0 && rg.every((d) => d < step * 0.86) && (rest.length > 2 || rg.length === 1);
      const lone = NOTE.test(rest[0].t) && rest[0].top - ls[k - 1].top > step * 1.05 && (rest.length === 1 || rg[0] < step * 0.86 || NOTE.test(rest[1].t));
      if (close || lone) {
        if (process.env.SHOW_NOTES) console.log("NOTES", p, rest.length, rest[0].t.slice(0, 60));
        ls = ls.slice(0, k);
        break;
      }
    }
    const left = median(ls.filter((l) => l.t.length > 40).map((l) => l.x));
    for (const [k, l] of ls.entries()) {
      const prev = k > 0 ? ls[k - 1] : undefined;
      if (paras.at(-1)?.head && prev && l.top - prev.top < step * 1.6 && l.t.length < 60 && !/[a-z]{3}/.test(l.t)) continue; // a heading's second line
      if (caps(l.t) && !/^[“"‘']/.test(l.t)) {
        const i = MEAD_PIECES.findIndex(([, re]) => re.test(l.t));
        if (i >= 0) {
          if (i !== piece + 1) throw new Error(`mead: piece ${i} after ${piece}: ${l.t}`);
          piece = i;
          paras.push({ lines: [l], head: true });
          continue;
        }

        if (/^I+[lI1]?\.?\s?[—-]|^Il+\.|^III|^JUDAISM/.test(l.t)) continue; // the part headings (ii., iii.)
        if (process.env.SHOW_CAPS) console.log("CAPS", p, l.t);
      }
      if (/^[*\s\dkKe]+$/.test(l.t) && /\*/.test(l.t)) continue; // a row of asterisks
      const indent = l.x - left > step * 0.9;
      const after = !!prev && l.top - prev.top > step * 1.25;
      const cur = paras.at(-1);
      if (!cur || cur.head || indent || after) paras.push({ lines: [l], head: false });
      else cur.lines.push(l);
    }
  }
  if (piece !== MEAD_PIECES.length - 1) throw new Error(`mead: ${piece + 1} pieces`);
  // Mead's own remarks (set in the larger type, with wider spacing) are left out; each is listed
  const lines: VLine[] = [];
  let ch = -1;
  let v = 0;
  for (const P of paras) {
    if (P.head) {
      ch++;
      v = 0;
      continue;
    }
    if (MEAD_NOTES.some((re) => re.test(P.lines.map((l) => l.t).join(" ")))) {
      console.log(`mead: left out (a footnote): pdf ${P.lines[0].page} ${P.lines[0].t.slice(0, 70)}`);
      continue;
    }
    if (MEAD_REMARKS.some((re) => re.test(P.lines[0].t))) {
      console.log(`mead: left out (Mead's remark): pdf ${P.lines[0].page} ${P.lines[0].t.slice(0, 70)}`);
      continue;
    }
    v++;
    for (const l of P.lines) lines.push({ ...l, key: `${ch + 1}:${v}` });
  }
  const settled = await settleLines("mead", lines, MEAD_WITS);
  const verses = new Map<string, string>();
  const pageOf = new Map<string, number[]>();
  for (const l of settled) {
    verses.set(l.key, verses.has(l.key) ? `${verses.get(l.key)} ${l.t}` : l.t);
    pageOf.set(l.key, [...(pageOf.get(l.key) ?? []), l.page]);
  }
  for (const [k, t] of verses)
    verses.set(
      k,
      quotes(t)
        .replace(/ +([,;:.!?])/g, "$1")
        .replace(/ ?— ?/g, "—")
        .replace(/ {2,}/g, " ")
        .trim(),
    );
  await dump("mead", verses, pageOf);
  applyRead("mead", MEAD_READ, verses);
  // the verses renumbered after the deletions; the print's unbalanced paragraphs follow them
  await resetVersion("mandaean-john-book", "mead");
  for (const book of MEAD_BOOKS) {
    const chapters: Chapter[] = [];
    const odd = new Set<string>();
    MEAD_PIECES.forEach(([b, , title], i) => {
      if (b !== book) return;
      const vs: Verse[] = [];
      for (const [k, t] of verses) {
        if (!k.startsWith(`${i + 1}:`)) continue;
        vs.push({ v: String(vs.length + 1), t });
        if (MEAD_ODD.includes(k)) odd.add(`${chapters.length + 1}:${vs.length}`);
      }
      chapters.push({ title, verses: vs });
    });
    await writeBook("mandaean-john-book", "mead", book, chapters, undefined, odd);
  }
}

// ───────────────────────────── Vivekachudamani (Madhavananda) ─────────────────────────────

const VIVEKA_BASE = { id: "vivekachudamanio00sankrich", xml: "vivekachudamanio00sankrich_djvu.xml" };
/** Other readings of the 1921 printing. (A DLI scan labelled 1921, in.ernet.dli.2015.326923, is a later revised edition: not used.) */
const VIVEKA_WITS = [
  // Windows' OCR of the base scan's own page images (another engine's reading of the 1921 printing)
  { id: "viveka-base-winocr", file: "-", weight: 1 },
  // the second edition (1932), to break ties only: later printings revise the wording, so no other edition may outvote the 1921 text
  { id: "rkas.618.vivekachudamanio0000swam", file: "rkas.618.vivekachudamanio0000swam_djvu.txt", weight: 0.4 },
];
const VIVEKA_LAST = 580;
/** Verses whose number the base OCR lost: [verse, its first words]. */
const VIVEKA_LOST: [number, number, RegExp][] = [
  [11, 11, /Work is for the purification/],
  [20, 20, /A firm conviction/],
  [26, 26, /Not\W* the mere indulgence/],
  [32, 32, /Others maintain/],
  [35, 35, /O Master, O friend/],
  [77, 77, /Sense-objects are/],
  [84, 84, /Whoever seeks to realise/],
  [93, 94, /The inner organ/],
  [98, 99, /Dream is a state/],
  [111, 111, /Rajas has its/],
  [114, 114, /Even\s+wise\s+and\.?\s+learned/],
  [195, 195, /But [lf]or delusion/],
  [236, 236, /Whatever a deluded man/],
  [240, 240, /[Ww]hich can be neither/],
  [260, 260, /That which, though One/],
  [277, 277, /The Yogi\S* mind/],
  [297, 297, /Cease to identify/],
  [334, 334, /The dwelling on external/],
  [337, 337, /There is no [Ll]iberation for/],
  [339, 339, /To reali[sz]e/],
  [341, 341, /To the Sanny\S*sin who/],
  [353, 353, /When the \S*tman\W+\S+ One with-/],
  [367, 367, /The first steps to Yoga/],
  [368, 368, /Living in a retired place serves/],
  [377, 377, /Sever thy craving/],
  [380, 380, /Here shines eternally/],
  [382, 382, /Strengthening one/],
  [397, 397, /By the elimination of all apparent/],
  [398, 398, /When the mind-fu/],
  [447, 447, /Through the reali[sz]ation (?:of one|that I am)/],
  [477, 477, /Himself knowing his/],
  [483, 483, /Where is the universe/],
  [498, 498, /That which is superimposed by/],
  [559, 559, /If ?a leaf falls/],
  [580, 580, /For those who\S* are afflicted/],
];
/** Readings from the page images (data/raw/gap-3/viveka-text.tsv read against the vivekachudamanio00sankrich scan). */
const VIVEKA_READ = String.raw`
# Every verse read in full on the page images of vivekachudamanio00sankrich by six readers (bands below). The print's
# own accents are kept as printed (acute or circumflex: Prárabdha, Prârabdha, Brahmâ), and its slips: 'indentifying'
# (268), 'the the body' (287), 'Tat-Twam-Asi' (241-2), 'on tne Truth' (359), 'Absolnte' (401), 'and and' (439),
# 'indentified' (490), 'or or' (559), 'to to' (563), 'repudiates' (245). Translator's notes and running heads the layout
# pass let through are taken out; verse endings it lost are put back.
# Doubtful readings, kept: 295 'things,' (a ghosted page; the mark may be another stop, the comma is kept); 510
# 'agentship,' (may be ';'); 359 'tne' (likely a broken h, kept as a misprint).
# ── verses 1-96 ──
1|I. I bow|I bow
2|di& cult|difficult
2|more so is male body|more so is a male body
2|Brahmmhood|Brahminhood
2|not- Self|not-Self
2|crore of births,|crore of births.
3|rare e in deed|rare indeed
3|Liberation and the|Liberation, and the
6|Brahmas|Brahmás
9|Yogarudha|Yogárudha
10|=|Let the wise and erudite man, having commenced the practice of the realisation of the Atman, give up all works and try to cut loose the bonds of birth and death.
11|=|Work is for the purification of the mind, not for the perception of the reality. The realisation of Truth is brought about by discrimination and not in the least by ten millions of acts.
13|Pranayamas, \_The wise—men of realisation.]|Pranayamas.
16|Scriptures and counter-arguments against them, one|Scriptures and refuting counter-arguments against them,—one
19|=|First is enumerated the discrimination between the Real and the unreal, next comes the aversion to the enjoyment of fruits (of one's actions) here and hereafter, (next is) the group of six attributes, viz., calmness and the rest, and (last) is clearly the yearning for Liberation.
20|20 A firm|A firm
21|Vairagya|Vairágya
21|Brahmahood|Brahmâhood
22|detached itself the manifold|detached itself from the manifold
24|Titiksha|Titikshâ
25|the D Guru|the Guru
25|Sraddha|Sraddhá
26|=|Not the mere indulgence of thought (in curiosity) but the constant concentration of the intellect (or the affirming faculty) on the ever-pure Brahman is what is called Samâdhána or self-settledness.
27|Mumukshuta|Mumukshutâ
28|Vairagya|Vairágya
32|32-. Others|Others
33|=|Who is versed in the Vedas, sinless, unsmitten by desire and a knower of Brahman par excellence, who has withdrawn himself into Brahman, calm, like fire that has consumed its fuel, who is a boundless reservoir of mercy that knows no reason, and a friend of all good people who prostrate themselves before him;—
36|world-forest and|world-forest, and
40|adopt:—as|adopt—as
41|protection, tion, the|protection, the
41|bids, him|bids him
41|give up all fear,|give up all fear.
42|pr Detection|protection
42|scriptures,,|scriptures,
43|existence; that|existence; that very way by which sages have gone beyond it, I shall inculcate to thee.
44|Samsara|Samsára
46|factors of Liberation|factors of Liberation in the case of a seeker; whoever abides in these, gets Liberation from the bondage of the body, which is the conjuring of Ignorance.
47|The 'fire|The fire
48|said;|said:
54|personally through|personally, through
54|make him SI know|make him know
56|nor.by|nor by
58|Scriptures»|Scriptures,
61|Bra'hman|Brahman
63|truth (the self|truth of the self
63|Brahman?—-it|Brahman?—it
72|legs., thighs|legs, thighs
72|head—»\ rs rs rv_»|head—
77| [Looks them eyes.—The mention of the eyes here is only typical, and implies the other sense-organs also; contact with the external world by any organ, is intended.]|
79|wlicfhave|who have
79|(Vairagya)|(Vairâgya)
79|Samsara (relative|Samsâra (relative
79|drowns half-way|drowns them half-way
80|known, as|known as
80|Samsara,|Samsára,
81|walks. in|walks in
84|8j4-. Whoever|Whoever
91| Caste—Brahmana &c. Order of life—Brahmacharya etc.]|
93-94|93—94. The inner|The inner
93-94|functions. the Manas|functions: the Manas
95|The same Prana becomes Prana, Apana, Vyana, Udana and Samåna|The same Prána becomes Prána, Apána, Vyána, Udána and Samána
96|Pranas|Pránas
96| j Nescience &'c.—See note on Sloka 55,] rs|
# ── verses 97-193 ──
98-99|=|Dream is a state of the soul distinct from the waking state, where it shines by itself. In dreams Buddhi, by itself, takes on the role of the agent and the like, owing to various desires of the waking state, while the supreme Atman shines in its own glory,—with Buddhi as its only superimposition, the witness of everything, and is not touched by the least work that the Buddhi does. As it is wholly unattached, it is not touched by any work that its superimpositions may perform.
102|functions of Prana and|functions of Prána and
102|characteristics of Prana proper|characteristics of Prána proper
103|of the At Atman.|of the Atman.
105|favoür-able|favourable
106|pleasurable only|pleasurable only as dependent on the Atman manifesting through them, and not independently, because the Atman is by its very nature the most beloved of all. Therefore the Atman is ever blissful, and never suffers misery.
108|or Ma} called|or Maya, called
109|=|She is neither existent nor non-existent nor partaking of both characters; neither same nor different nor both;—neither composed of parts nor an indivisible whole nor both; She is most wonderful and cannot be described in words.
110|respective functions,|respective functions.
111|=|Rajas has its Vikshepa-Shakti or projecting power which is of the nature of an activity, and from which this primeval flow of activity has emanated. From this also, the mental modifications such as attachment and the rest and grief and the like are continually produced.
112|=|Lust, anger, avarice, arrogance, spite, egoism, envy and jealousy etc.—these are the dire attributes of Rajas, from which this worldly tendency of man is produced. Therefore Rajas is a cause of bondage.
113|=|Ávriti or the veiling power is the power of Tamas which makes things appear other than what they are. It is this that causes man's repeated transmigrations, and starts the action of the projecting power (Vikshepa).
114|=|Even wise and learned men and men who are clever and adepts in the vision of the exceedingly subtle Atman, are overpowered by Tamas and do not understand the Atman even though clearly explained in various ways. What is simply superimposed by delusion, they consider as true, and attach themselves to its effects. Alas! How powerful is the great Avriti Shakti of dreadful Tamas!
115|' Absence|Absence
116|of Tarn as. One|of Tamas. One
119|=|The traits of pure Sattva are cheerfulness, the realisation of one's own Self, supreme peace, contentment, bliss, and steady devotion for the Atman, by which the aspirant enjoys bliss everlasting.
120|of a» the compound of the three Gunas the|of as the compound of the three Gunas is the
123|desert,|desert.
125|or cover-|or coverings.
129|servants! rv "v.|servants!
131|whose essence|whose essence is the constant realisation of infinite Bliss, who is ever the same, yet reflecting through the different mental modifications, and commanded by whom the organs and Pranas perform their functions.
132|the Akasa|the Ákása
132|own efful-|own effulgence.
135| [1Prakriti—the Mother of the entire manifested universe. Gross and subtle universe—the world of matter and thought. The Witness of Buddhi—all actions that we seem to be doing are really done by Buddhi, while the Self ever stands aloof, the only Absolute Entity.]|
136| \ Identity//—instead of with the gross, subtle and causal bodies. Established nature—By our very nature we are ever identified with Brahman, but through ignorance we think we are limited and so forth.]|
136|firmly established|firmly estalished
137|Non-self this is|Non-self—this is
139|{Avriti)|(Avriti)
139|as Rahu does the orb of the sun|as Râhu does the orb of the sun.
140|Vikshepa the projecting|Vikshepa, the projecting
141|of Samsara full|of Samsâra full
143|clouds, y violent|clouds, violent
147|=|This bondage can be destroyed neither by weapons nor by wind, nor by fire, nor by millions of acts—by nothing except the great sword of the Knowledge of discrimination, sharpened by the grace of the Lord, Paramatman.
149|=|Covered by the sheaths like the material one and the rest, which are the products of Its own power, the Self ceases to appear, like the water of a tank by its accumulation of sedge.
150|=|On the removal of that sedge the perfectly pure water that allays the pangs of thirst and gives immediate joy, appears unobstructed before the man.
151| Eliminated—Discriminated as being other than the Self. Indwelling—dwelling within the heart of all.]|
153| \_All se?ise-ol)jects—specially the body and its|
155|transient, audit is|transient, and it is
155| {Manifold—not a simple, and subject to constant transformations.]|
159|the body. »v »s rv v|the body.
161|bones ahd filth|bones and filth
162|=|As long as the book-learned man does not give up his mistaken identification with the body and organs etc., which are unreal, there is no talk of emancipation even for him, be he ever so erudite in the Vedanta and morals.
163|identify tliy self|identify thyself
163|with the living also.|with the living body also.
167|such as T and|such as 'I' and
169|Ignorance (Avidya) outside|Ignorance (Avidyá) outside
169|mind is Avidya,' the|mind is Avidyá; the
171|universal experience. Hence|universal experience. Hence man's relative existence is simply the creation of the mind, and has no objective reality.
176|=|In the forest-tract of sense-pleasures there prowls a huge tiger called mind. Let good people who have a longing for liberation never go there.
177|=|The mind continually produces for the experiencer all sense-objects without exception, whether perceived as gross or fine; the differences of body, caste, order of life, and tribe, as well as the varieties of qualification, action, means and results.
178|=|Deluding the Jiva who is unattached Pure Intelligence, and binding him by the ties of body, organs and Pranas, the mind causes him to wander, with ideas of 'I' and 'mine,' amidst the varied enjoyment of results achieved by himself.
179|evil of siiperimposition,|evil of superimposition,
181|When -this|When this
182| r A U actions—that are done with selfish motives. Hearing etc.—i. e. hearing (from the lips of the Guru), reflection and meditation, of the highest Vedantic truth—the identity of the Jiva and Brahman.] ]|
183|=|Neither can the Mental Sheath be the Supreme Self, because it has a beginning and an end, is subject to modifications, is characterised by pain and suffering, and is an object. Whereas the subject can never be identified with the objects of knowledge.
184|=|Buddhi with its modifications and the organs of knowledge, having the characteristics of the agent, forms the Vijnánamaya Kosha or Knowledge Sheath, which is the cause of man's transmigration.
185|function of### knowledge|function of knowledge
186-187|it per- performs|it performs
188|duties, ts, functions|duties, functions
189|immutable. It becomes|immutable, It becomes
192|questioned,' Be|questioned, "Be
193|=|"Therefore the Jivahood of the Soul also must have no end, and its transmigration continue for ever. How then can there be liberation for the soul? Kindly enlighten me on this point, O revered Teacher."
# ── verses 194-295 ──
194|delu i;ion can never be accepted as a fact,|delusion can never be accepted as a fact.
197|delu-- sion lasts, being caused by indiscrimination tion due|delusion lasts, being caused by indiscrimination due
198-199|=|Avidyá or Nescience and its effects are likewise considered as beginningless. But with the rise of Vidya or Realisation, the entire effects of Avidyá, even though beginningless, are destroyed together with their root—like dreams on waking up from sleep. It is clear that the phenomenal universe, even though beginningless, is not eternal,—like previous non-existence.
205|ceases to exists this|ceases to exist, this
207|(Anandamaya)|(Ánandamaya)
212|his identity?'|his identity?"
213-214|hast tightly said|hast rightly said
213-214|through-the sharpest|through the sharpest
217|manifests It' self|manifests Itself
217|felt the Ex'.sieiice-Knowledge-Bliss Absolute;;,|felt as the Existence-Knowledge-Bliss Absolute;
220-222|reflection of the Ghi oi it|reflection of the Chit in it
220-222|neither interior nor fully and|neither interior nor exterior, and
223|identity with f;lie Brahman|identity with the Brahman
223|by mea.ns of|by means of
225|Existence, Knowledge the Absolute|Existence, Knowledge, the Absolute
225|triumphant.###|triumphant.
226| Nothing else—Everything but the Self is an appearance merely.]|
227| [1Free thought—We imagine all sorts of things through ignorance. but Brahman is ever beyond them, and is the only Reality.]|
228| l Fictitious name merely—Quoted in sense from the Chhandogya Upa., Ch. VI.]|
232|=|If the universe were real as it is, there would be no cessation of the dualistic element, the Scriptures would be falsified, and the Lord Himself would become guilty of an untruth: None of these three is considered either desirable or wholesome by the noble-minded.
233|"But I am not in them/" And the beings are not in Me. "|"But I am not in them," "And the beings are not in Me."
235|through dgh delusion|through delusion
236|% 236. Whatever|Whatever
240|which can be neither|Which can be neither
241-242|=|If thus the Sruti, in the dictum "Thou art That" (Tat-Twam-Asi), repeatedly establishes the absolute identity of Brahman (or Isvara) and Jiva, denoted by the terms That (Tat) and Thou (Tvam) respectively, divesting these terms of their relative associations, then it is the identity of their implied, not literal, meanings which is sought to be inculcated, for they are of contradictory attributes to each other—like the sun and a glow-worm, the king and a servant, the ocean and a well, or Mount Meru and an atom.
243| \_ Mahat—See note on Sloka 123. And the rest—the grosser manifestations that proceed from Mahat. Five sheaths—note on Sloka 125.]|
244|=|These two are the superimpositions of the Isvara and the Jiva, and when these are perfectly eliminated there is neither Isvara nor Jiva. A kingdom is the insignia of a king, and a shield of the soldier, and when these are taken away, there is neither king nor soldier.
245|=|The Vedas themselves in the words "Now then is the injunction" etc., repudiates the duality imagined in the Brahman. One must needs eliminate those two superimpositions by dint of realisation supported by the authority of the Vedas.
247|their?;2/z>< meanings|their implied meanings
247|retaining in will do either|retaining in toto do either
251|our very Self,. therefore thou art that Pacified, Pure, Su- Supreme Brahman, the One without a second. Os|our very Self, therefore thou art that Pacified, Pure, Supreme Brahman, the One without a second.
252|=|As the place, time, objects, knower, etc. called up in dream are all unreal, so is also the world experienced here in the waking state, for it is all an effect of one's own ignorance. Because this body, the organs, and egoism etc. are also thus unreal, therefore thou art the Pacified, Pure, Supreme Brahman, the One without a second.
257|=|That which is the substratum of the universe with its various subdivisions, which are all creations of delusion; which Itself has no other support; which is distinct from the gross and subtle; which has no parts; and has verily no exemplar;—that Brahman art thou, meditate on this in thy mind.
258|from birth,' growth|from birth, growth
263|of all. free from|of all, free from
263|the Existence- Knowledge-Bliss|the Existence-Knowledge-Bliss
264|inculcated above,, one|inculcated above, one
266|Ke who lives|He who lives
267|The' sages|The sages
267|Våsanås|Vásanás
269|modifications, tions, and|modifications, and
274|Supreme If,|Supreme Self,
275|for the Self,- the Atman|for the Self, the Atman
276|eliminated there takes|eliminated, there takes
276|of the At man.|of the Atman.
277|277 The Yogi's|The Yogi's
279|=|Knowing for certain that the Prárabdha work will maintain this body, remain quiet and do away with thy superimposition carefully and with fortitude.
289|give tip both|give up both
293|=|This objective universe is absolutely unreal; neither is Egoism a reality, for it is observed to be momentary. How can the perception that I know all, be true of Egoism etc., which are momentary?
294|=|But the real 'I' is that which witnesses the Ego and the rest. It exists always, even in the state of profound sleep. The Sruti herself says, "It is birthless, eternal" etc. Therefore the Paramatman is different from the gross and subtle bodies.
295|=|It is the knower of all changes in things, subject to change, therefore It should be eternal and changeless. The unreality of the gross and subtle bodies is again and again clearly noticed in imagination, dream and profound sleep.
# ── verses 296-392 ──
297|>( 297. Cease|Cease
300|eternally blissful and|eternally blissful and self-luminous.
303|how can one|how can one hope for recovery? Similar is the effect of Egoism on the Yogi's Liberation.
307|the Atman.### VrVKKACIIUDAMANi to|the Atman.
309|rooted out, "f this|rooted out, this
311|greedy after senses sense-pleasures|greedy after sense-pleasures
311|sense-objects verily|sense-objects is verily
313|alwavs|always
317|this is considered as|this is considered as Liberation-in-life.
320|Prarabdha|Prárabdha
321|Brahma's son|Brahmâ's son
321|death itself|death itself.
324|does V not|does not
329|distinction. Yajurveda «jV.—The Taittiriya Upanishad (II. vii.) which belongs to the Vajurveda. J|distinction.
330|terror to him. ft r-s|terror to him.
331|misery after misery,,|misery after misery,
332|He has devoted|He who has devoted
332|destroyed..|destroyed.
334|334 The dwelling|The dwelling
335|Liberation. rv <v» rs|Liberation.
337|Il There is|There is
338|superim superimpositions|superimpositions
341|=|To the Sannyasin who has gone through the act of hearing, the Sruti passage, "Calm, self-controlled" etc., prescribes Samadhi, for his realisation of the universe as his own self.
343|=|The Projecting Power, through the aid of strong Veiling Power, connects a man with the syren of the egoistic idea and distracts him through the attributes of that.
344|unreal objects.###|unreal sense-objects.
345|bond of Sion|bond of delusion
347|(Thence follow) v.'s) the|(Thence follows) the
352|Peace. r Truth—The identity of jiva and Brahman. Obstructions—mentioned in Sloka 347.]|Peace.
353|=|When the Atman—the One without a second—is realised by means of the Nirvikalpa Samadhi, then the heart's knot—viz., ignorance—is totally destroyed.
354|Param Paramatman|Paramatman
355|mind. r Forbearing—having forbearance or fortitude. Free from Action—x. e. selfish action.]|mind.
356|second-hand talks. \_dabble talks.—Reading them from books etc.]|second-hand talks.
358|a bhra,nara.|a bhramara.
359|for other actions|for all other actions
359|bhraniara|bhramara
359|on the Truth|on tne Truth
362|purified "thus|purified thus
363|everywhere and always|everywhere and always the manifestation of one's real nature,—without any effort.
364|=|Reflection should be considered a hundred times superior to hearing, and meditation a hundred thousand times superior to reflection even, but the Nirvikalpa Samadhi is simply infinite in its results.
366|=|Hence with your mind calm and the senses controlled always drown the mind in the Paramatman who is within, and through the realisation of your identity with Brahman destroy the darkness created by Nescience which is without beginning.
367|=|The first steps to Yoga are control of speech, non-receiving of gifts, entertaining no hope, freedom from activity, and always living in a retired place.
368|=|Living in a retired place serves to control the sense-organs, control of the senses helps to control the mind, through control of the mind egoism is destroyed, and this again gives the Yogin an unbroken realisation of the Bliss of Brahman. Therefore the man of reflection should always strive only to control the mind.
369|this again; restrain|this again restrain
369|Peace.-|Peace.
370|Manas j Buddhi|Manas, Buddhi
370|into that,|into that.
371|=|When this is stopped, the man of reflection is found to be easily detached from everything and gets the experience of an abundance of everlasting Bliss.
372|=|It is the man of dispassion (Vairagyam) alone who is fit for this internal as well as external renunciation, for the dispassionate man, out of the desire to be free, relinquishes both internal and external attachment.
373|=|It is only the dispassionate man who, being thoroughly grounded in Brahman, can give up the external attachment for the sense-objects and the internal attachment for egoism etc.
374|both /ire there|both are there
374|Liberation tion that|Liberation that
375|there "'s Samadhi|there is Samadhi
376|since this the gateway|since this is the gateway
376|Self. I Suzerainty etc,—Because the Realisation of the Self, the One without a second, is the real independence, for it is everlasting Bliss and there is nobody to dispute it.}|Self.
377|Zn. Sever|Sever
378|=|Fixing the mind firmly on the Ideal, Brahman, and restraining the external organs in their respective centres; with the body held steady, and taking no thought for its maintenance; attaining the identity with Brahman; and being one with It, always drink joyfully of the Bliss of Brahman in thy own Self, without a break. What is the use of other things which are entirely hollow?
379|=|Giving up the thought of the not-Self which is evil and productive of misery, think of the Self, the Bliss Absolute, which conduces to Liberation.
380|=|Here shines eternally the Atman, the Self-effulgent Witness of everything, which has the Buddhi for Its seat. Making this Atman which is distinct from the unreal, the Ideal, meditate on It as thy own Self, excluding all other thought.
382|=|Strengthening one's identification with This, and giving that up with egoism and the rest, one must live without any concern for them, as if they were trifling things, like a cracked jar or the like.
383|Infinite SeH.|Infinite Self.
384|=|One should behold the Atman, the Indivisible and Infinite, free from all Upadhis (supervening conditions) of the body, organs, Pranas, Manas and egoism etc. which are creations of one's own ignorance,—like the infinite sky.
385|a pitcher a receptacle|a pitcher, a receptacle
386|Brahmå|Brahmá
386|realise ones own|realise one's own
387|=|That in which something is imagined to exist through delusion, is, when rightly discriminated, that thing itself, and not distinct from it. When the delusion is gone, the reality about the snake falsely perceived, becomes the rope. Similarly the universe is in reality the Atman.
388|Self is Brahma,|Self is Brahmá,
390|pure. \_From the body egoism.—See Sloka 384.|pure.
391|'Thou and 'I,'|'Thou' and 'I,'
392|=|The Sruti, in the passage, "Where one sees nothing else etc.," declares by an accumulation of verbs the absence of duality, in order to remove the false superimpositions.
# ── verses 393-488 ──
393|=|The Supreme Brahman is, like the sky, pure, absolute, infinite, motionless and changeless, devoid of interior or exterior, the One Existence, without a second, and is one's own Self. Is there any other object of Knowledge (than Brahman)?
394|subject t The|subject? The
394|Brahman; ths whole|Brahman; this whole
395|whose glories; scriptures proclaim, as thy own Self„ live|whose glories the scriptures proclaim, as thy own Self, live
396|essence of the Good and|essence of the Good, and
397|iv. By the|By the
398|=|When the mind-functions are merged in the Supreme Atman, the Brahman, the Absolute—none of this phenomenal world is seen, whence it is reduced to mere talk.
399|=|In the One Entity (Brahman) the conception of the universe is a mere phantom. Whence can there be diversity in that which is changeless, formless, and Absolute?
400|concepts p's of|concepts of
401|hi the One Entity perfectly hill|In the One Entity perfectly full
401|Absolntc,—|Absolnte,—
402| {Root of delusion—i. e. Ignorance.]|
405|=|The Srutis themselves declare that this dualistic universe is but a delusion from the standpoint of absolute truth. This is also experienced in the state of dreamless sleep.
406|something else. is|something else is
406|snake.. The|snake. The
407|=|This apparent universe has its root in the mind, and never persists after the mind is annihilated. Therefore dissolve the mind by concentrating it in the Supreme Self, which is thy inmost Essence.
412|of 11 limiting adjuncts, the|of all limiting adjuncts,—the
415|very root,' in|very root, in
416|=|The knower of Truth does no more care whether this body, spun out by the threads of Prárabdha work, falls or remains,—like the garland on a cow—for his mind-functions are at rest in the Brahman, the Essence of Bliss.
418|his mind,, internally|his mind, internally
422|=|The result of Knowledge should be the turning away from unreal things, and attachment to these is the result of ignorance. This is observed in the case of one who knows a mirage and things of that sort, and one who does not. Otherwise, what other tangible result do the knowers of Brahman obtain?
424|no pi ore appear|no more appear
431|characteristic of one|characteristic of one liberated-in-life.
434|of one liberated-|of one liberated-in-life.
436|'I and mine with|'I and mine' with
436|a man liberated-|a man liberated-in-life.
439|a man liberated-|a man liberated-in-life.
444|has na.. longer|has no longer
445|mention Prarabdha|mention Prârabdha
445|such a man,, and|such a man, and
446|Prarabdha work is|Prârabdha work is
447|A-4-7. Through|Through
453|The Prarabdha work|The Prârabdha work
454|of Prarabdha work|of Prârabdha work
455|=|The man who has awakened from sleep never has any idea of 'I' or 'mine' with regard to his dream-body and the dream-objects that ministered to that body, but lives quite awake, as his own Self.
458|imagine the Pralabdha|imagine the Prârabdha
459|=|The Srutis, whose words are infallible, declare the Atman to be "birthless, eternal and undecaying." So, to the man who lives identified with That, how can the Prârabdha be attributed?
460|=|The Prârabdha can be maintained only so long as one lives identified with the body. But no one admits that the man of realisation ever identifies himself with the body. Hence the Prârabdha should be rejected in his case.
461|=|The attributing of Prârabdha to the body even is certainly a delusion. How can something that is superimposed (on another) have any existence, and how can that which is unreal have a birth? And how can that which has not been born at all, die? So how can the Prârabdha exist for something that is unreal?
462-463|root by knowledge,|root by Knowledge,
462-463|the Prarabdha, but|the Prárabdha, but
464|=|There is only Brahman, the One without a second, infinite, without beginning or end, transcendent, and changeless; there is no duality whatsoever in It.
467|whatsoever in It|whatsoever in It.
472|which is. Bliss|which is, Bliss
474|the Bxistence-Knowledge-Bliss|the Existence-Knowledge-Bliss
474|while ones own|while one's own
476|the Srutis instruct|the Srutis, instruct
477|MA Himself|Himself
481|(of Samadhi is|(of Samadhi) is!
483|=|Where is the universe gone, by whom removed, and where is it merged? It was just now seen by me, and has it ceased to exist?—It is passing strange!
484|=|In the ocean of Brahman filled with the nectar of Absolute Bliss, what is to be shunned and what accepted, what is other (than oneself) and what different?
485|from everything else|from everything else.
487|afflictions' of|afflictions of
# ── verses 489-580 ──
490|beyond.### activity|beyond activity
491|Atnian|Atman
491|Knowledge. I "Different from the seer &c.~\ never identify myself with any activity of the organs or the mind, for I am no longer finite.]|Knowledge.
494|Narayana|Narayaṇa
495|the not-Self Previously—|the not-Self previously.
498|49S. That which is superimposed by th.e grossly|That which is superimposed by the grossly
499|things mined|things illumined
500|connection, with|connection with
500|of the. body|of the body
502|always:he same|always the same
503|=|How can there be merits and demerits for me who am without organs, without mind, changeless, and formless,—who am the Realisation of Bliss Absolute? The Sruti also mentions this in the passage, "Not touched &c."
509|of the jar|of the jar.
514|Brahman the One|Brahman, the One
514|of all beyond|of all, beyond
514|Knowledge, edge Infinitude|Knowledge, Infinitude
515|changeless without|changeless, without
515|eternal,,|eternal,
516| {Indivisible—without break.]|
520|Seeing worthy|Seeing the worthy
521|=|The universe is an unbroken series of perceptions of Brahman, hence it is in all respects nothing but Brahman. See this with the eye of illumination and a serene mind, under all circumstances. Is one who has eyes ever found to see all around anything else but forms? Similarly, what is there except Brahman to engage the intellect of a man of realisation?
522|exceed- ingly|exceedingly
522|who i would|who would
526|imaginings, of|imaginings—of
533|unreal, in- insignificant—to appear at all|unreal, insignificant—to appear at all?
534|Paranas|Puranas
534|meaning?.|meaning?
538| "This is a splendid setting forth of the free life of a true Sannyasin. Without fear—because of their identification with Brahman, the One without a second. Quarters&€.—He goes nude, that is. Any bark etc.—this is suggested by the word m in the text. Bark, or cloth, or anything may be their dress.]|
543| Powerful: The Atman is his wealth, power, and everything.]|
544|omnipresent is lie.|omnipresent is he.
545|this knower of Brahman who always lives without the|this Knower of Brahman who always lives without the body-idea.
547|Rahu called|Rahu is called
548|body etc, as|body etc., as
551|Prarabdha|Prárabdha
553|=|He who, giving up all such considerations as this is a fit object of meditation and this is not, lives as the Absolute Atman, is verily Shiva Himself, and he is the best among Knowers of Brahman.
554|perfect knower|perfect Knower
555|Knower ox Brahman|Knower of Brahman
558|=|For, the giving up of the body is not Liberation, nor that of the staff and water-bowl, but Liberation consists in the destruction of the heart's knot, which is Nescience.
559|S$9. If|If
560|body,- organs|body, organs
561|superve'iing adjuncts|supervening adjuncts merely.
562|=|The Sruti passage, "Verily is this Atman immortal, my dear," mentions the immortality of the Atman in the midst of perishable things that are subject to modification.
563|busk|husk
563| [}Husk: Another reading for gy is j; Kata IS a kind of straw, and the other word means cloth.]|
565|=|As when a jar is broken, the space enclosed by it becomes palpably the limitless space, so when the supervening adjuncts are destroyed, the Knower of Brahman verily becomes Brahman Itself.
567|=|Realising thus the isolation that comes of disembodiedness and becoming eternally identified with the Absolute Reality, Brahman, the sage no longer suffers transmigration.
570|=|Bondage and liberation may be talked of when there is the presence or absence of a covering veil. But there can be no covering veil for the Brahman, which is always uncovered for want of a second thing besides Itself. If there be, the Non-duality of Brahman will be contradicted, and the Srutis can never brook duality.
571|trans- ierred|transferred
575|=|I have to-day repeatedly revealed to thee, as to one's own son, this excellent and profound secret, which is the inmost purport of all Vedanta—the crest of the Vedas—considering thee an aspirant after liberation, purged of the taints of this Iron Age, and of a mind free from desires.
578|=|Thus by way of a dialogue between the teacher and the disciple, has the nature of the Atman been ascertained for the easy comprehension of seekers after liberation.
579|Sruti,,|Sruti,
580|=|For those who are afflicted, in the way of the world, by the burning pain due to the sunshine of threefold misery; who through delusion wander about in a desert in search of water;—for them here is the triumphant message of Sankara pointing out, within easy reach, the comforting ocean of nectar—the Brahman, the One without a second—to lead them on to liberation!
# ── from the fresh sample (60 verses): a speck under the n, not a dot (p. 214) ──
494|Narayaṇa|Narayana
`;

async function viveka() {
  const vocab = await englishVocab();
  const pages = djvuLines(await iaXml(VIVEKA_BASE.id, VIVEKA_BASE.xml));
  const english = (t: string) => {
    const ws = t.split(/\s+/).map(keyOf).filter((w) => w.length > 1);
    const known = ws.filter((w) => vocab.has(w));
    return known.length >= 1 && known.length / Math.max(1, ws.length) >= 0.5;
  };
  const START = /^(\d{1,3})(?:-(\d{1,3}))? ?[.,] ?(.*)$/;
  const first = pages.findIndex((ls) => ls.some((l) => /^[1Il]\. ?I bow to Govinda/.test(l.t)));
  if (first < 0) throw new Error("viveka: no verse 1");
  const step = median(pages.slice(first, first + 40).flatMap((ls) => ls.slice(1).map((l, k) => l.top - ls[k].top)).filter((d) => d > 50 && d < 110));
  const lines: VLine[] = [];
  let next = 1;
  let cur = "";
  let note = false;
  for (let p = first; p < pages.length && next <= VIVEKA_LAST + 1; p++) {
    let ls = pages[p].slice().sort((a, b) => a.top - b.top);
    // the running head with the page number
    if (ls.length && /VIVEK|^\d+$|^[A-Z\s.]{6,}\d*$/.test(ls[0].t.trim()) && ls[0].t.length < 40) ls = ls.slice(1);
    for (const [k, l] of ls.entries()) {
      const t = l.t.trim();
      if (!/[A-Za-z]{2}/.test(t)) continue; // specks and figures
      // (a verse number's 1 read as I or l)
      const m = START.exec(t.replace(/^([\dIl|]{1,3})(?=[-.,])/, (x) => x.replace(/[Il|]/g, "1")));
      // a verse whose number the OCR lost or garbled: found by its first words (read on the page images)
      const lost = VIVEKA_LOST.find(([v, , re]) => v === next && re.test(t));
      if (lost) {
        note = false;
        cur = lost[1] > lost[0] ? `${lost[0]}-${lost[1]}` : String(lost[0]);
        next = lost[1] + 1;
        lines.push({ ...l, key: cur });
        continue;
      }
      const n = m ? +m[1] : 0;
      if (m && n > next && n <= next + 3 && m[3] && english(m[3]) && process.env.LENIENT) {
        for (let k = next; k < n; k++) console.log(`LOST ${k}: before pdf ${p} ${t}`);
        next = n;
      }
      if (m && n === next && (m[3] ? english(m[3]) || m[3].length < 4 : true)) {
        note = false;
        const to = m[2] ? +(m[1].slice(0, m[1].length - m[2].length) + m[2]) : n;
        cur = to > n ? `${n}-${to}` : String(n);
        next = to + 1;
        lines.push({ ...l, key: cur });
        continue;
      }
      // the translator's notes, in brackets
      if (/^[^A-Za-z\d]{0,2}\[/.test(t)) note = true;
      if (note) {
        if (/\]/.test(t)) note = false;
        cur = "";
        continue;
      }
      // the Sanskrit text (no reading in the English OCR), or a wider space
      const gap = k > 0 ? l.top - ls[k - 1].top : 0;
      if (!english(t) || gap > step * 1.7) cur = "";
      if (cur && next > VIVEKA_LAST + 1) cur = "";
      if (cur) lines.push({ ...l, key: cur });
    }
  }
  if (next !== VIVEKA_LAST + 1) throw new Error(`viveka: verses up to ${next - 1}, expected ${VIVEKA_LAST}`);
  const settled = await settleLines("viveka", lines, VIVEKA_WITS);
  const verses = new Map<string, string>();
  const pageOf = new Map<string, number[]>();
  for (const l of settled) {
    const t = verses.has(l.key) ? l.t : l.t.replace(START, "$3").trim();
    verses.set(l.key, verses.has(l.key) ? `${verses.get(l.key)} ${t}` : t);
    pageOf.set(l.key, [...(pageOf.get(l.key) ?? []), l.page]);
  }
  for (const [k, t] of verses)
    verses.set(
      k,
      quotes(t)
        .replace(/ +([,;:.!?])/g, "$1")
        .replace(/ ?— ?/g, "—")
        .replace(/ {2,}/g, " ")
        .trim(),
    );
  await dump("viveka", verses, pageOf);
  applyRead("viveka", VIVEKA_READ, verses);
  const vs: Verse[] = [...verses].map(([k, t]) => {
    const [a, b] = k.split("-");
    return b ? { v: a, to: b, t } : { v: a, t };
  });
  await resetVersion("vivekachudamani", "madhavananda");
  // 192: the disciple's question opens there and runs on into 193, as printed
  await writeBook("vivekachudamani", "madhavananda", "vivekachudamani", [{ title: "Vivekachudamani", verses: vs }], 1, new Set(["1:192"]));
}

// ───────────────────────────── main ─────────────────────────────

const ALL: Record<string, () => Promise<void>> = { saivite, mead, viveka };

async function main() {
  const want = process.argv.slice(2);
  for (const w of want) if (!ALL[w]) throw new Error(`unknown job ${w}`);
  for (const [name, fn] of Object.entries(ALL)) if (!want.length || want.includes(name)) await fn();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
