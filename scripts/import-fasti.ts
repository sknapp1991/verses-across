/**
 * Ovid's Fasti, "literally translated into English prose, with copious notes" by Henry T. Riley (The Fasti, Tristia,
 * Pontic Epistles, Ibis, and Halieuticon of Ovid; London: H. G. Bohn, 1851; public domain), for Library Across.
 *
 * Source: the archive.org scan fastitristiapont00ovid (data/raw/fasti-riley/, the PDF and its djvu.txt), read through
 * the PDF's OCR text layer (scripts/pdf-lines.py) because the text and Riley's footnotes are told apart by where the
 * lines sit and how big the type is, which the djvu.txt does not keep. Only the Fasti is taken (PDF pages 22–267, the
 * book's pp. 1–246); the Tristia and the rest of the volume are left out, as are the title pages, Riley's preface and
 * introduction, and the "Contents" summary at the head of each book (Riley's argument, not the translation).
 *
 * Chapter = one book of the Fasti (January … June); verse = paragraph. Riley's footnotes are gathered at the end of
 * each chapter after a verse "Notes", one verse each ("Note. The festivals.] — Ver. 1. Literally, …"), in order; their
 * marks are taken out of the text. The notes are numbered 1–99 and then again from 1 in the print; the OCR misreads
 * many of the numbers, so a note is found by where it starts (an indented small-type line with its catchword and "]")
 * and the order is checked by its "Ver." line number; on every page the marks taken out must equal the notes found.
 *
 * OCR slips are corrected only where the page image was read (FIXES, by page) or the slip is unmistakable (WORDS);
 * the print's æ/œ ligatures are restored (LIGS); the Greek Riley quotes in his notes, which the OCR turns into Latin
 * letters, is retyped from the images. A pale streak on p. 87 of the print (PDF p. 108) has taken some letters, and
 * the scan has lost the last line of the notes on p. 48 (PDF p. 69): those places are marked […].
 *
 *   npx tsx scripts/import-fasti.ts
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { joinLines, mode, pageLines, pdfPages, vocabulary, type Line } from "./lib/pdf-lines";
import { resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";

export const WORK = "fasti";
export const BOOK = "fasti";
export const VERSION = "riley-fasti";
const PDF = path.join(ROOT, "data", "raw", "fasti-riley", "fastitristiapont00ovid.pdf");
const FIRST = 22; // PDF page of "THE FASTI; OR, CALENDAR OF OVID. BOOK THE FIRST."
const LAST = 267; // "END OF THE FASTI."
const MONTHS = ["January", "February", "March", "April", "May", "June"];
const ORD = ["FIRST", "SECOND", "THIRD", "FOURTH", "FIFTH", "SIXTH"];
const DEBUG = process.env.DEBUG_FASTI;

const HEAD = /FASTI|F\^STI|FA3TI|fifem|[EP]ASTI|CALE|OVID|OYID|OTID|^\[?[bB1l]\.\s*[ivxlIVXLnh]+[.,]|^[ivx]+\. \d+/;
/** The first line of each book's text, where its "Contents" summary ends. */
const BODY_STARTS = [/^The festivals,/, /^The month of Janus is brought/, /^Ma[rReE][sS], thou warlike God/, /^" Fa[vy]our the poet/, /^You inquire for what reason/, /^This month, too, has varying causes/];
type L = Line & { page: number; h: number; m?: number };
const dbg: string[] = [];

async function main() {
  const pages = pdfPages(PDF, FIRST, LAST).map((p, k) =>
    pageLines(p).map((l) => {
      const x = { ...l, page: FIRST + k, h: l.y1 - l.y0 } as L;
      x.t = fixLine(x);
      return x;
    }).filter((l) => l.t),
  );

  // body[book] = text lines with paragraph marks; notes[book] = note line groups
  const body: { l: L; para: boolean; short: boolean }[][] = ORD.map(() => []);
  const notes: L[][][] = ORD.map(() => []);
  let book = -1;
  let inContents = false;
  for (const ls0 of pages) {
    const page = ls0[0]?.page;
    let ls = ls0;
    // the running head ("2 THE FASTI ; [B. I. 1—8." / "B. I. 8—21.] OR, CALENDAR OF OVID. 3"): the top line, which the
    // OCR sometimes breaks into two or three (page number, title, verse numbers)
    if (page !== FIRST) {
      let n = 1;
      while (n < 3 && ls[n].y0 < ls[0].y0 + 14 && (HEAD.test(ls[n].t) || /^\d{1,3}$/.test(ls[n].t))) n++;
      dbg.push(`head ${page}: ${ls.slice(0, n).map((l) => l.t).join(" | ")}`);
      ls = ls.slice(n);
    }
    // the printer's signature at the foot ("B 2", "C", "I *"): a short line, not at the left margin
    const last = ls[ls.length - 1];
    if (last && last.t.length <= 6 && last.x0 > 100 && !/[a-z]{3}/.test(last.t)) {
      dbg.push(`sig ${page}: ${last.t}`);
      ls = ls.slice(0, -1);
    }
    ls = ls.filter((l) => !/^E[NK]D OF THE [FE]ASTI\.?$/.test(l.t));

    const kept: L[] = [];
    for (const l of ls) {
      const b = /^BOOK THE (\w+)\.?$/.exec(l.t);
      if (b) {
        book = ORD.indexOf(b[1]);
        if (book < 0) throw new Error(`fasti: book heading ${l.t}`);
        continue;
      }
      if (page === FIRST && book < 0) continue; // title lines
      if (/^CONTENTS\.?$/.test(l.t)) {
        inContents = true;
        continue;
      }
      if (inContents && BODY_STARTS[book].test(l.t)) inContents = false;
      if (inContents) {
        dbg.push(`contents ${page}: ${l.t}`);
        continue;
      }
      kept.push(l);
    }
    if (!kept.length) continue;
    const split = splitNotes(kept);
    const text = kept.slice(0, split);
    // paragraphs: a line indented from the page's margin after a line that ends a sentence or falls short
    const left = mode(text.map((l) => l.x0));
    const right = mode(text.filter((l) => l.x1 - l.x0 > 150).map((l) => l.x1));
    for (const l of text) {
      const prev = body[book][body[book].length - 1];
      const ind = l.x0 - left >= 6 && l.x0 - left <= 22;
      const prevEnds = !prev || /[.!?:;'"’”)\]—]$/.test(prev.l.t) || prev.short;
      body[book].push({ l, para: !prev || (ind && prevEnds), short: l.x1 < right - 20 });
    }
    noteGroups(kept.slice(split), notes[book], mode(kept.map((l) => l.x0)));
  }
  if (book !== 5) throw new Error(`fasti: ended in book ${book + 1}`);

  const vocab = vocabulary([...body.flat().map((b) => b.l.t), ...notes.flat(2).map((l) => l.t)]);
  VOCAB = vocab;
  await resetVersion(WORK, VERSION);
  let total = 0;
  for (let b = 0; b < 6; b++) {
    checkNotes(b, notes[b]);
    const paras: string[] = [];
    let cur: string[] = [];
    for (const { l, para } of body[b]) {
      if (para && cur.length) {
        paras.push(clean(joinLines(cur, vocab)));
        cur = [];
      }
      dbg.push(`body ${l.page}: ${l.t}`);
      cur.push(dropMarks(l));
    }
    if (cur.length) paras.push(clean(joinLines(cur, vocab)));
    const ns = notes[b].map((g) => noteText(g, vocab));
    const verses: Verse[] = [...paras, "Notes", ...ns].map((t, k) => ({ v: String(k + 1), t }));
    verify(b, paras, ns);
    const title = `Book ${["I", "II", "III", "IV", "V", "VI"][b]}. ${MONTHS[b]}`;
    await writeChapter(WORK, VERSION, BOOK, b + 1, verses, undefined, title);
    total += verses.length;
    console.log(`${b + 1} ${title.padEnd(20)} ${String(paras.length).padStart(4)} paras ${String(ns.length).padStart(4)} notes`);
  }
  if (DEBUG) writeFileSync(DEBUG, dbg.join("\n"));
  if (verifyErrors.length) throw new Error(`fasti: ${verifyErrors.length} problems:\n${verifyErrors.slice(0, 40).join("\n")}`);
  for (const [p, a] of FIXES) if (!fixUsed.has(p + a)) throw new Error(`fasti: fix not found on page ${p}: ${a}`);
  const unused = [...WORDS.map(([a]) => a).filter((a) => !wordsUsed.has(a)), ...LIGS.filter((w) => !ligsUsed.has(w))];
  if (unused.length) throw new Error(`fasti: word fixes not used: ${unused.join(", ")}`);
  for (const w of LIGS) if (!ligsUsed.has(w)) throw new Error(`fasti: ligature word not found: ${w}`);
  console.log(`fasti: 6 chapters, ${total} verses`);
  for (let p = FIRST; p <= LAST; p++) if ((marksOnPage.get(p) ?? 0) !== (startsOnPage.get(p) ?? 0)) problems.push(`page ${p}: ${marksOnPage.get(p) ?? 0} marks, ${startsOnPage.get(p) ?? 0} notes`);
  if (problems.length) console.log(`notes to review (${problems.length}; per-page mark and note counts all agree, so these are the print's or the OCR's numbering):\n  ${problems.join("\n  ")}`);
}

/**
 * Checks on a finished book: text and notes present, no running heads, page numbers, footnote figures or OCR
 * debris left, and Greek (Riley's quotations, retyped) only in the notes.
 */
const verifyErrors: string[] = [];
function verify(b: number, paras: string[], ns: string[]) {
  const where = `fasti book ${b + 1}`;
  if (paras.length < 10 || ns.length < 90) throw new Error(`${where}: ${paras.length} paragraphs, ${ns.length} notes`);
  for (const t of [...paras, ...ns]) {
    const bad =
      /FASTI|CALENDAR OF OV|OB, CAL|\[b\. [ivx]/.exec(t) ?? // running head
      /[*•■<>\\~^|#£®™§{}%@=_]/.exec(t) ?? // OCR debris
      /[a-z][,.;:!?'"]?\d{1,2}(?=[\s,.;:!?'")—-]|$)/.exec(t.replace(/\d+(?:st|nd|rd|th|d)\b/g, "")) ?? // a footnote mark
      /(^|\s)\d{1,3}(\s|$)/.exec(paras.includes(t) ? t : "") ?? // a stray figure in the text (a page number)
      (paras.includes(t) ? /[Ͱ-Ͽἀ-῿]/.exec(t) : null) ?? // Greek in the text
      // a note's words in the text (a carried-over note line the type-size test missed): a verse reference, a date
      // of the city, the annotator's "allude" / "the poet means"
      (paras.includes(t) ? /\b[VY]er\.\s*\d|\ba\. u\. c\.|\bperhaps allude|\b(the poet|Ovid) (means|alludes|says)|\bliterally\b/.exec(t) : null) ??
      // stray marks in the text: a word broken by a hyphen and a space ("azure- coloured"), a capital inside a word,
      // a slash (a quote read as "/"), doubled or mixed stops (",,", ";,"), a dash run into a hyphen, quotes
      // jammed together ("\"'There")
      (paras.includes(t) ? /[A-Za-z]- [a-z]|[a-z][A-Z]|\/|\(\(|,,|;,|—-|-—|"'(?=[A-Z])/.exec(t) : null) ??
      // a stop before a small letter that is not an abbreviation's (a footnote mark), a stop glued to the next word,
      // a stop after "?" or "!", a space before punctuation (an ellipsis apart), a double space
      [...t.matchAll(/([A-Za-zÀ-ÿ]+)\.\s+[a-z]/g)].find((m) => !isAbbrev(m[1])) ??
      /(^|[\s(])\.[A-Za-z]|[?!][;:,.]|  | [,;:!?]| \.(?!\.\.)/.exec(t);
    if (bad) verifyErrors.push(`${where}: "${bad[0]}" in: ${t.slice(Math.max(0, bad.index - 40), bad.index + 40)}`);
    if (/\[…\]/.test(t)) dbg.push(`gap: ${t.slice(0, 60)}`);
  }
  if (!ns.every((n) => /^Note\. .{1,200}?\] — /.test(n))) dbg.push(`note heads: ${ns.filter((n) => !/^Note\. .{1,200}?\] — /.test(n)).length} unusual`);
}

/**
 * Corrections to the OCR, line by line, each checked against the page image: [PDF page, as OCR'd, as printed].
 * Applied before the footnote marks come out. Each must match.
 */
const FIXES: [number, string, string][] = [
  // footnote marks the OCR misread (so they can come out like the rest) and quotes read as figures
  [26, "origin M of", "origin25 of"],
  [27, "office^ then", "office,34 then"],
  [34, "courts P", "courts.77"],
  [36, "jar?5'83", 'jar?"83'],
  [41, "sacrifice '.\"u", 'sacrifice."14'],
  [53, "Pallas, w my", "Pallas,84 my"],
  [56, 'forest," no', "forest,99 no"],
  [56, "creature j1", "creature;1"],
  [86, 'Etrurian soil. "', "Etrurian soil."], // its mark "82" is a piece of its own
  [98, "Gabiiu", "Gabii34"],
  [108, "Vesta y are", "Vesta9 are"],
  [108, "ashes. lu When", "ashes.10 When"],
  [123, "horns :m", "horns:60"],
  [126, "Vain/5", 'vain."'],
  [130, "crown ;so", "crown;80"],
  [136, "perfumes 2 mixed", "perfumes2 mixed"],
  [132, "born,ss", "born,88"],
  [142, "his father.1'", 'his father."'],
  [145, "libera'5", 'libera"'],
  [148, "Phrixus.5'51", 'Phrixus."51'],
  [155, "' Aprilis9 from", "'Aprilis' from"],
  [162, "Sisyphus.4®", "Sisyphus.46"],
  [166, "Divinity/5", 'Divinity."'],
  [178, 'initiated" choose', "initiated99 choose"],
  [178, "tears, 9S)", "tears,98)"],
  [186, "animal™", "animal,22"],
  [202, "the starls", "the star18"],
  [220, "intervening n", "intervening73"],
  [228, 'deceive." "Wash', 'deceive.99 "Wash'],
  [233, "away 5 my", "away; my"],
  [233, "sway.5 His", "sway.' His"],
  [236, "embrace ; ll and", "embrace;11 and"],
  [260, 'followed,"', "followed,99"],
  // a note whose number the OCR lost
  [261, "Contrary to the commands,']", "6 Contrary to the commands.']"],
  // Riley quotes Greek in his notes; the OCR reads it as Latin letters. Retyped from the page images (the accents
  // are hard to see in the scan: where unclear, the usual accent is given).
  [26, "a(f)pbg", "ἀφρὸς"],
  [31, "x^w>", "χάω"],
  [31, "%uo>", "χύω"],
  [44, "'Aywvia", "Ἀγωνία"],
  [44, "'Ayai^fc", "Ἀγῶνες"],
  [51, "TrpocreXrjvol", "προσεληνοὶ"],
  [51, "' Pra3lunites.>", "' Prælunites.'"],
  [54, "taria, a", "ἑστία, a"],
  [59, "cra/Baoroe. from aepw", "σεβάστος from σεβῶ"],
  [63, "irk\\avoi", "πέλανοι"],
  [70, "(tw^w/", "σώζω,'"],
  [72, "dig, 'twice/ and Panno,", "δὶς, 'twice/ and βάπτω,"],
  [75, "lifia", "ἅμα"],
  [75, "dpvg", "δρῦς"],
  [81, "aXicrj", "ἀλκή"],
  [86, "Avkcuov", "Λύκαιον"],
  [94, "XaXelp", "λαλεῖν"],
  [105, "KpaSaiva)", "κραδαίνω"],
  [112, "eXivo-u)", "ἑλίσσω"],
  [112, "kwoq ovpd", "κυνὸς οὐρά"],
  [130, "Xvsiv", "λύειν"],
  [130, "fiaprj", "βαρῆ"],
  [143, "\\eif3w", "λείβω"],
  [149, "vs<ps\\r}.", "νεφέλη."],
  [155, "a<ppoe", "ἄφρος"],
  [163, "epwc*", "ἔρως,"],
  [166, "ira'uo", "παίω"],
  [167, "fipovTrj", "βροντή"],
  [167, "(Trtpoirn", "στεροπή"],
  [167, "atcpuv", "ἄκμων"],
  [168, "KsKsvu)", "κελεύω"],
  [170, "firjrpayvprai", "μητραγύρται"],
  [174, "'At, 'At", "Ἀι, Ἀι"],
  [174, "*Aiae,\\", "Αἴας."],
  [175, "fiaivopai", "μαίνομαι"],
  [177, "ayeXacrrog warpa", "ἀγέλαστος πέτρα"],
  [177, "'EXsvviz", "Ἐλεύσις"],
  [183, "kvKoifirjaic", "ἐνκοίμησις"],
  [188, "Ka[j,7rTio", "κάμπτω"],
  [189, "7rupp6c", "πυρρὸς"],
  [192, "atypo Siena", "ἀφροδίσια"],
  [198, "lioXv/ivia", "Πολύμνια"],
  [205, "letter ^r,", "letter Ψ,"],
  [205, "from vg,", "from ὗς,"],
  [207, "X^copoQ", "χλωρὸς"],
  [237, "orpi£o>", "στρίζω"],
  [245, "\"Earia", "Ἑστία"],
  [245, "'utttijii", "ἵστημι"],
  // other slips, read against the page images
  [25, "wh^n", "when"],
  [27, "thr£e", "three"],
  [27, "to ,§£11", "to sell"],
  [30, "sena|^-house", "senate-house"],
  [30, "'CapitoliunV", "'Capitolium'"],
  [34, "the teeming-", "the teeming"],
  [38, "9|", "9¾"],
  [39, "by-", "by"],
  [41, "viminahV", "viminalis'"],
  [44, "Lition,", "lation,"],
  [52, "took- up", "took up"],
  [59, "from- the", "from the"],
  [67, "<3f", "of"],
  [68, "Bcemonian", "Hæmonian"],
  [77, "earth- is", "earth is"],
  [78, "Maocimus", "Maximus"],
  [80, "cye", "'ye"],
  [87, "iSiaia", "Diana"],
  [87, "JwVCO", ""], // a reader's pencil note above "Diana"
  [87, "jEoIus", "Æolus"],
  [100, "It was- not", "It was not"],
  [104, "Gradivus>", "Gradivus,"],
  [106, "Maes, thou", "Mars, thou"],
  [112, "Thai", "That"],
  [114, "strTL", "still"],
  [124, "Qfr", "off"],
  [136, "o£", "of"],
  [142, "gret t", "great"],
  [146, "Jive", "five"],
  [150, "Seivius", "Servius"],
  [153, "himTros", "him Tros"],
  [154, "woocU", "woods"],
  [156, "iEsea", "Ææa"],
  [158, "X)irth", "birth"],
  [158, "^She", "She"],
  [164, "tink^'ng", "tinkling"],
  [170, "<e the", "\" the"],
  [171, "CeZcence", "Celænæ"],
  [174, "Hyacinth^", "Hyacinth.]"],
  [177, "Rook of Son*ow.^", "Rock of Sorrow.]"],
  [179, "PirausJ]", "Piræus.]"],
  [180, "GygesJ]", "Gyges.]"],
  [124, "EliciusJ]", "Elicius.]"],
  [192, "p7*ostitutes-~\\", "prostitutes.]"],
  [201, "%first", "first"],
  [207, "Ified", "I fled"],
  [210, "ozYwill", "oil will"],
  [214, "mioct", "mixt"],
  [217, "bea?is", "beans"],
  [223, "C<£sar", "Cæsar"],
  [223, "bach?", "back?"],
  [228, "^om", "from"],
  [230, "a^-powerful", "all-powerful"],
  [235, "junction^", "junction.]"],
  [235, "Cama.", "Carna."],
  [243, "ha^ve", "have"],
  [244, "airJ]", "air.]"],
  [253, "of ike cliff", "of the cliff"],
  [259, "fAcwwith", "thou with"],
  [262, "cThe", "'The"],
  [264, "' tivas", "'twas"],
  [265, "sug^", "sug-"],
  [46, "Anstceus", "Aristæus"],
  [52, "Pagascecn", "Pagasæan"],
  [55, "Tegeceari]", "Tegeæan.]"],
  [73, "McBonian", "Mæonian"],
  [74, "Id<zan", "Idæan"],
  [75, "Tegeaa", "Tegeæa"],
  [171, "Celsenee", "Celænæ"],
  [205, "veiv,", "ὕειν,"],
  [127, "d/j.7re\\oc", "ἄμπελος"],
  [177, "4f Mother", '"Mother'],
  [31, "#c]", "&c.]"],
  [118, "text=", "text."],
  [147, "Bobbed of you?* pay", "Robbed of your pay"],
  [120, "did'st^ms^", "did'st first"],
  [82, "arm^'i^", "arm just"],
  [69, "Literally, %", "Literally, '"],
  [155, "c Aphrodite ■/", "'Aphrodite,'"],
  [189, "de^utum", "defrutum"],
  [193, "^neid", "Æneid"],
  [195, "^urora", "Aurora"],
  [243, "arms«3r", "arms.37"],
  [243, "prayer ; 1 became", "prayer ; I became"],
  [72, "laugh at \\\\n& pretext", "laugh at this pretext"],
  [88, "called 6 curis '", "called 'curis'"],
  [91, "dead.5,", "dead.'"],
  [151, '* " Alme', "'\" Alme"],
  [151, '" 1 cried', '" I cried'],
  [165, "fi\\e", "five"],
  [200, "'juniores,7", "'juniores,'"],
  [218, "nature 1 now", "nature I now"],
  [235, "junction 8 of", "junction8 of"],
  [235, "nations/9 says", 'nations," says'],
  [242, "34 The third Moon]", "34 The third Moon.]"], // the print has no "Ver." in this note
  [135, "'tentorial This", "'tentoria.' This"],
  [135, "'porapa,'", "'pompa,'"],
  [172, "perndus", "perfidus"],
  [68, "fiurytion", "Eurytion"],
  [148, "aiyig", "αἰγίς"],
  [133, "fadvena/", "'advena,'"],
  [133, "1 stranger/", "'stranger,'"],
  [134, "ykvea", "γένεα"],
  [203, "awayj]", "away.]"],
  [141, "a.tj.c", "a.u.c"],
  [112, "but then-", "but their"],
  [254, "Ven 501", "Ver. 501"],
  [251, "knees.1", "knees.'"],
  [257, "garments J\\", "garments.]"],
  [260, "would that 1 could", "would that I could"],
  [130, "\\ttitov Kprjvrj", "ἵππου κρήνη"],
  [69, "Bis quiniviri", "Bis quini viri"],
  [70, "quiries having", "[…]quiries having"], // the scan has lost the last line of p. 69's notes
  [126, "Flam ens", "Flamens"],
  [173, "The Trinac.", "The Trinac-"],
  [241, "found .mentioned", "found mentioned"],
  [148, "feast ,of", "feast of"],
  [251, "o/* Vesta", "of Vesta"],
  // p. 108: a pale streak across the scan has taken some letters; what cannot be read is marked […]
  [108, "b' fore", "before"],
  [108, "trembler' Vr priestess", "trembled […] her priestess"],
  [108, "affrighted r beneath", "affrighted […] beneath"],
  [108, "the despisr arned", "the despise[…]arned"],
  [108, "Vestals used t", "Vestals used […]"],
  [108, "on the dt^", "on the d[…]"],
  [108, "fillet was *", "fillet was […]"],
  [108, "Maxiraus, this dream was ominous Ox -", "Maximus, this dream was ominous o[…]"],
  [108, "Herodotus .", "Herodotus […]"],
  [108, "circumstaru", "circumstan[…]"],
  [97, "Kadfii\\oi", "κάδμιλοι"],
  [263, "skies, .the", "skies, the"],
  [233, "mine. ?Tis", "mine. 'Tis"],
  [114, "jvdress", "dress"], // a pencil mark beside the line
  [37, "Fahricius", "Fabricius"],
  // commas and a semicolon read as stops (their tails faint), checked at 400 dpi
  [30, "Tarpeia. whose", "Tarpeia, whose"],
  [69, "Mount Pindus.", "Mount Pindus,"],
  [112, "also Helice.", "also Helice,"],
  [122, "buried there. or", "buried there, or"],
  [173, "your memory .", "your memory ;"],
  [205, "Claudia Quinta.", "Claudia Quinta,"],
  // opening quotes read as letters
  [207, "he says, e Do thou", "he says, 'Do thou"],
  [209, "of friendship. c My care", "of friendship. 'My care"],
  [209, "alarm. c Give me", "alarm. 'Give me"],
  [209, "said ; f my adviser", "said ; 'my adviser"],
  [32, '62 l The air*"]', "62 'The air.']"],
  // references: "book" run on to its number, "iii" read as "hi" or "L", "Ecl." as "Eel."
  [105, "book L, 1. 296", "book i., 1. 296"],
  [125, "bookiii. 1. 405", "book iii. 1. 405"],
  [128, "booki. c. viii.", "book i. c. viii."],
  [185, "Book hi., c. 3", "Book iii., c. 3"],
  [218, "Virgil, Eel. viii.", "Virgil, Ecl. viii."],
  [223, "Flaccus (Book hi. c- 2.)", "Flaccus (Book iii. c. 2.)"],
  [264, "See Book hi. 1. 263", "See Book iii. 1. 263"],
  [230, "Od. iv. 1. Ministrum", "Od. iv. l. Ministrum"], // "l." as printed
  // note heads and Gower's verses (third review)
  [23, "feeble barge/", "feeble barge.'"],
  [57, "The Greatest. ,']", "The Greatest.']"],
  [83, "The 'plain.']", "The plain.]"],
  [104, "of Equina,54", "of Equiria,54"],
  [104, "54 'Equina.']", "54 'Equiria.']"],
  [131, "Thy 'plighted faith.']", "Thy plighted faith.]"],
  [137, "nations.'] — \"Ver.", "nations.] — Ver."],
  [197, "down to lay.*", "down to lay.'"],
  [232, "error, June, / tell thee", "error, June, I tell thee"], // "I" read as "/"
  // book 3, proofread against the page images
  [107, "he enjoys he?°; and", "he enjoys her; and"], // her
  [108, "ther • of these", "ther ; of these"], // semicolon read as bullet
  [111, "and Mycenae the", "and Mycenæ the"], // ligature as printed
  [111, "name of Mars, It was", "name of Mars. It was"], // period
  [114, "call the Rhanmes,", "call the Rhamnes,"], // Rhamnes
  [117, "hundred and fire days", "hundred and five days"], // five
  [118, "of but« a few", "of but a few"], // stray mark
  [118, "a man of Borne.", "a man of Rome."], // Rome
  [118, "thee, 0 Eomulus,", "thee, O Romulus,"], // Romulus
  [121, "madness of bis steeds", "madness of his steeds"], // his
  [123, "cups fall of fragrant", "cups full of fragrant"], // full
  [123, "hold them. ♦Then Numa", "hold them. Then Numa"], // stray mark
  [124, "blood has lied,", "blood has fled,"], // fled
  [124, "\"Of a man/' adds", "\"Of a man,\" adds"], // quote
  [124, "■words, tardy,", "words, tardy,"], // stray mark
  [125, "unfamiliar hi worship", "unfamiliar in worship"], // in
  [125, "He entitles it ' ancile,5", "He entitles it ' ancile,'"], // closing quote read as 5
  [126, "steal it, Mamurius,", "steal it. Mamurius,"], // period
  [127, "bride of Tithomis,", "bride of Tithonus,"], // Tithonus
  [130, "formerly lie sought", "formerly he sought"], // he
  [130, "he was faithless/'", "he was faithless.\""], // closing quote
  [130, "they fall, I used", "they fall. I used"], // period
  [131, "man ; ' change but", "man ;' change but"], // closing quote belongs after man;
  [132, "And,, indeed,", "And, indeed,"], // double comma
  [132, "a flame s7 in me", "a flame57 in me"], // footnote 57 misread
  [132, "now receiving V She", "now receiving ?\" She"], // question mark and quote
  [134, "number of lier cups", "number of her cups"], // her
  [136, "and creeps as she", "and weeps as she"], // weeps
  [137, "in war/' says", "in war,\" says"], // quote
  [138, "death. (i Anna,", "death. \" Anna,"], // opening quote
  [138, "that T owe much", "that I owe much"], // I
  [139, "the wolves, The horned", "the wolves. The horned"], // period
  [140, "Bovillae,-0 in the", "Bovillæ,20 in the"], // footnote 20; ligature
  [141, "her hand/' The lover", "her hand.\" The lover"], // closing quote
  [141, "The newly -made Goddess", "The newly-made Goddess"], // stray space
  [142, "the task of? duty,", "the task of duty,"], // stray mark
  [143, "of this My poem.", "of this my poem."], // lowercase my
  [143, "of \" Libaniina\" and", "of \" Libamina\" and"], // Libamina
  [144, "and Silenns, the", "and Silenus, the"], // Silenus
  [145, "\"Liber,55 the \"vestis libera\" [the chess of 'freedom'] is", "\"Liber,\" the \"vestis libera\" [the dress of freedom] is"], // closing quote read as 55; dress; no quotes round freedom
  [149, "the oracular'02 tripod", "the oracular52 tripod"], // footnote 52 misread
  // book 1, proofread against the page images
  [25, "now. If it is lawful", "flow. If it is lawful"], // now -> flow
  [30, "toil,\" which the", "toil, which the"], // stray quote
  [32, "the air/2 the earth", "the air,62 the earth"], // comma + footnote 62
  [34, "two hues. \" The", "two lines. \" The"], // hues -> lines
  [35, "the reason/' says Janus", "the reason,\" says Janus"], // closing quote
  [35, "first of all Vs \" That", "first of all ?\" \" That"], // question mark + closing quote
  [36, "i( A fair omen", "\" A fair omen"], // opening quote
  [38, "again9- that", "again94 that"], // footnote 94, stray hyphen
  [40, "and Misstate so", "and this state so"], // this state
  [40, "earth wras fit", "earth was fit"], // wras -> was
  [40, "and/' shewing his key, ( ' these,\"", "and,\" shewing his key, \" these,\""], // quotes
  [42, "taken up '?\"", "taken up ?\""], // stray mark
  [42, "may he open", "may lie open"], // he -> lie
  [42, "the IWt being", "the bolt being"], // bolt
  [42, "ministers l7 of", "ministers17 of"], // footnote 17
  [43, "constellations. \"When, therefore,", "constellations. When, therefore,"], // stray quote (none printed)
  [45, "' Welly gnaw", "' Well, gnaw"], // Well,
  [46, "Bacchus/1 thy foe", "Bacchus,41 thy foe"], // comma + footnote 41
  [46, "Caerulean mother44", "Cærulean mother44"], // ligature as printed
  [47, "m her impiety", "in her impiety"], // m -> in
  [49, "they inflame. It k", "they inflame. It is"], // k -> is
  [50, "Night, C5 because", "Night,65 because"], // footnote 65
  [51, "'part of it which", "part of it which"], // stray quote
  [51, "great Areas.72", "great Arcas.72"], // Arcas
  [53, "sought by us/' she", "sought by us,\" she"], // closing quote
  [54, "gods of Iliuni.", "gods of Ilium."], // Ilium
  [57, "was up torn,", "was uptorn,"], // one word
  [57, "Typhosus5 is", "Typhœus5 is"], // Typhœus
  [58, "the undented priest", "the undefiled priest"], // undefiled
  [59, "therefrom, — -for instance", "therefrom, — for instance"], // stray hyphen
  [59, "entitled ( Great/19 thy", "entitled 'Great,'19 thy"], // quotes
  [59, "e the greatest/ for", "'the greatest,' for"], // quotes
  [59, "rites e august ;' 21 the", "rites 'august ;' 21 the"], // opening quote
  [59, "called c august' when", "called 'august' when"], // opening quote
  [61, "are bein propitiated", "are being propitiated"], // g lost in print (gap visible); being
  [63, "feast 1 And", "feast ? And"], // question mark (output had !)
  // book 5, proofread against the page images
  [199, "of fall growth", "of full growth"], // fall -> full
  [199, "from, the topmost", "from the topmost"], // stray comma
  [200, "persons, ( Fathers.'", "persons, 'Fathers.'"], // ( -> opening quote
  [201, "moon. Evauder, an", "moon. Evander, an"], // Evauder -> Evander
  [207, "a Ml precedent", "a full precedent"], // Ml -> full
  [209, "consideration. ( Thou seemest", "consideration. 'Thou seemest"], // ( -> opening quote
  [209, "c to have some", "'to have some"], // c -> opening quote
  [209, "disclosed : ' and", "disclosed :' and"], // closing quote attaches to disclosed
  [210, "the casks, Honey, too", "the casks. Honey, too"], // comma -> period
  [210, "name of (( pecunia.\"", "name of \"pecunia.\""], // (( -> opening double quote
  [211, "these men, The people", "these men. The people"], // comma -> period
  [212, "crimes. Oftthnes have", "crimes. Ofttimes have"], // Oftthnes -> Ofttimes
  [213, "these games/' I was", "these games.\" I was"], // /' -> ."
  [214, "loiis,56 with", "loüs,56 with"], // ii -> ü (printed Ach-loüs, sic, no e)
  [215, "other part The son", "other part. The son"], // lost period
  [216, "that' disposition", "that disposition"], // stray mark
  [216, "ing, Often did", "ing. Often did"], // comma -> period
  [218, "father ! depart/' he", "father ! depart,\" he"], // /' -> ,"
  [218, "■sprinkling his burnt", "sprinkling his burnt"], // stray mark
  [219, "was Kemus. Alas", "was Remus. Alas"], // Kemus -> Remus
  [219, "my honour/' As he", "my honour.\" As he"], // /' -> ."
  [221, "early youth. L", "early youth."], // stray mark at line end
  [221, "assented to Ms desire", "assented to his desire"], // Ms -> his
  [221, "Gods. \"'There is", "Gods. \"There is"], // stray mark after opening quote
  [222, "deserts/'", "deserts.\""], // /' -> ."
  [223, "the Eoman eagle", "the Roman eagle"], // Eoman -> Roman
  [223, "these [Divinities, do", "these Divinities, do"], // stray raised space/lead mark, not a bracket (see report)
  [228, "time/' says he", "time,\" says he"], // /' -> ,"
  [228, "rises from gam, and", "rises from gain, and"], // gam -> gain
  [229, "lights. The", "fights. The"], // lights -> fights
  [229, "thou saidst, c Hear", "thou saidst, 'Hear"], // c -> opening quote
  // book 2, proofread against the page images
  [67, "of c Februa ;' 3 and", "of ' Februa ;' 3 and"], // stray c for opening quote
  [67, "dialect was f Februa ;'", "dialect was ' Februa ;'"], // stray f for opening quote
  [67, "asking for the c Februa ;'", "asking for the ' Februa ;'"], // stray c for opening quote
  [67, "for the ' Februa ' by name", "for the 'Februa' by name"], // quote placement (output had 'Februa 'by)
  [73, "we of r equestrian rank32", "we of equestrian rank32"], // stray r
  [73, "be overleap t by", "be overleapt by"], // split word
  [76, "the ' Bear ; ' the ' Bear- ward ' has", "the 'Bear;' the 'Bear-ward' has"], // quote placement and split word
  [77, "has a had omen", "has a bad omen"], // had -> bad
  [78, "said he, ' ' that nothing", "said he, \"that nothing"], // opening double quote
  [81, "be my love. \"66 The", "be my love.\"66 The"], // closing quote attached
  [85, "n are still in", "it are still in"], // damaged it
  [90, "a reason, trilling indeed", "a reason, trifling indeed"], // trilling -> trifling
  [90, "the fields used, to", "the fields used to"], // speck read as comma
  [92, "believe it, bat their", "believe it, but their"], // bat -> but
  [94, "the banks/' and", "the banks,\" and"], // stray mark
  [95, "seed-corn j22 Progne", "seed-corn ;22 Progne"], // j -> semicolon
  [102, "utmost, \" said he.", "utmost,\" said he."], // closing quote attached
  [102, "with me, Lucre tia ;", "with me, Lucretia ;"], // split word
  [103, "will surely he over-", "will surely be over-"], // he -> be
  // book 4, proofread against the page images
  [154, "And he, 'Latinus, is", "And he, Latinus, is"], // speck before Latinus, no quote printed
  [160, "Fortuna Yirilis ;40", "Fortuna Virilis ;40"], // Y for V
  [162, "Mars ; Hdcyone, that", "Mars ; Halcyone, that"], // Hdcyone
  [163, "Saturn, ( Best of", "Saturn, 'Best of"], // ( for opening single quote
  [165, "Sagaritis lie ceases", "Sagaritis he ceases"], // lie for he
  [165, "c Away with those torches!5 at another, ( Away", "'Away with those torches!' at another, 'Away"], // c / 5 / ( for single quotes
  [165, "scourges ! ' Ofttimes", "scourges!' Ofttimes"], // closing quote attached wrong side
  [165, "cry was, s Such are", "cry was, 'Such are"], // s for opening single quote
  [165, "the realms of IHum.", "the realms of Ilium."], // IHum
  [165, "of chastity/ The senate", "of chastity.' The senate"], // lost period + quote
  [169, "had erected ;, before", "had erected ; before"], // stray comma
  [170, "\" Tell me/' said I,", "\" Tell me,\" said I,"], // /' for ,"
  [170, "worthless coins V \" Because\"", "worthless coins ?\" \"Because,\""], // V for ?"; lost comma after Because
  [171, "first games79 m our", "first games79 in our"], // m for in
  [171, "\" Why, then/' said I,", "\" Why, then,\" said I,"], // /' for ,"
  [171, "(e The ancients,\"", "\" The ancients,\""], // (e for opening double quote
  [172, "hill of Quirinus,,,", "hill of Quirinus,\""], // closing quote
  [172, "*f This was the day", "\" This was the day"], // *f for opening double quote (the 'f This was slip)
  [175, "his azure- coloured steed", "his azure-coloured steed"], // split word
  [176, "she rills every place", "she fills every place"], // rills for fills
  [176, "the gigantic Typhosus,", "the gigantic Typhœus,"], // Typhosus
  [177, "\"Mother/' says", "\"Mother,\" says"], // /' for ,"
  [177, "lonely hills V9 The", "lonely hills ?\" The"], // V9 for ?"
  [178, "\"J pray that thy", "\"I pray that thy"], // J for I
  [178, "serve up the -repast,", "serve up the repast,"], // stray hyphen
  [178, "milk. JTwas midnight,", "milk. 'Twas midnight,"], // JT for 'T
  [182, "' ' fero,\" [to bear]", "\"fero,\" [to bear]"], // ' ' for opening double quote
  [183, "13 f c 0 king, thou", "13 \" O king, thou"], // f c 0 for opening quote + O
  [185, "two ' lustra.5", "two 'lustra.'"], // 5 for closing single quote (print has only ' here)
  [186, "wool-bearing nock,", "wool-bearing flock,"], // nock
  [187, "Barn, too, rosemary,", "Burn, too, rosemary,"], // Barn
  [187, "from my stalls, Whether", "from my stalls. Whether"], // comma for period
  [190, "no need/' said", "no need,\" said"], // /' for ,"
  [191, "death/' Remus, in", "death.\" Remus, in"], // /' for ."
  [193, "Him, the Eutulians and", "Him, the Rutulians and"], // E for R
  [194, "for the Earn of Helle,", "for the Ram of Helle,"], // Earn
  [195, "burnt up, Instead of", "burnt up. Instead of"], // comma for period
  // book 6, proofread against the page images
  [232, "under Iris influence", "under his influence"], // his
  [232, "she said, i( 0 poet", "she said, \" O poet"], // opening quote
  [233, "my own Mycenae, and", "my own Mycenæ, and"], // ligature as printed
  [233, "said to me, c To thee", "said to me, ' To thee"], // opening quote
  [233, "altars am. I worshipped", "altars am I worshipped"], // stray period
  [234, "tuin, and my own Lanuvium6", "tum, and my own Lanuvium6"], // Laurentum (Lauren-tum)
  [234, "Junonius to he found", "Junonius to be found"], // be
  [234, "my own grandson/' Juno", "my own grandson.\" Juno"], // closing quote
  [236, "the cruel Nymph, The", "the cruel Nymph. The"], // period
  [237, "of the Mar si14 transforms", "of the Marsi14 transforms"], // split word
  [238, "thy charge ! \" She had", "thy charge !\" She had"], // closing quote
  [238, "find a remedy ! \"", "find a remedy !\""], // closing quote
  [238, "a two* year-old sow", "a two-year-old sow"], // hyphen
  [242, "Campus Martins. This", "Campus Martius. This"], // Martius
  [243, "-reflected back the purple", "reflected back the purple"], // stray mark
  [246, "the ground. Yestais lying", "the ground. Vesta is lying"], // Vesta is
  [247, "Lampsaeus50 is wont", "Lampsacus50 is wont"], // Lampsacus
  [249, "\"Twas now the hour", "'Twas now the hour"], // apostrophe
  [249, "hurl down into, the midst", "hurl down into the midst"], // stray comma
  [249, "bucklers. Ail hope", "bucklers. All hope"], // All
  [249, "the Yelabra59 are", "the Velabra59 are"], // Velabra
  [251, "his son Laomedon,", "his son Laomedon."], // period
  [252, "why dost thou exult? \"", "why dost thou exult?\""], // closing quote
  [252, "the Theb an Goddess.71", "the Theban Goddess.71"], // split word
  [257, "king ; »slay thy", "king ; slay thy"], // stray mark
  [257, "in amazement,, the", "in amazement, the"], // double comma
  [259, "lire, and a flame", "fire, and a flame"], // fire
  [259, "quatrus ;9' Minerva", "quatrus ;97 Minerva"], // footnote figure 97 misread
  [260, "banquet. 3Twas now night", "banquet. 'Twas now night"], // apostrophe
  [261, "said, c Depart ye/ and", "said, ' Depart ye,' and"], // quotes
  [261, "round,5 The late", "round.5 The late"], // period
  [262, "I said, f It still", "I said, ' It still"], // opening quote
  [262, "I cried ; c farewell!", "I cried ; ' farewell!"], // opening quote
  [262, "The rivers bank", "The river's bank"], // apostrophe
  [267, "Clio answered — i( Thou", "Clio answered — \" Thou"], // opening quote
  [267, "nor should' st thou", "nor should'st thou"], // split word
];
/** Pages where the text's last line(s) are really a footnote carried over from the page before (the type-size test
 *  misses them): the line the carried note starts with. */
const CARRY = new Map<number, string>([
  [29, "Tiberius and Germanicus. He may"], // the end of note 44 ("our princes"), set just below the text
  [54, "his father supplied to"], // the end of note 84 ("Pallas"), set below the text
  [60, "that 'augeo"],
  [105, "mence the month of March"],
  [143, "king of Thebes, her son"],
]);

/**
 * Words the OCR misreads the same way wherever they come: [as OCR'd, as printed], whole words. Each was looked up
 * in the page images (or, for the "iv" = "w" kind, in context). Each must still be found.
 */
const WORDS: [string, string][] = [
  ["noiv", "now"], ["ivell", "well"], ["sivay", "sway"], ["ivert", "wert"], ["daivn", "dawn"], ["ivave", "wave"],
  ["ivhile", "while"], ["ivho", "who"], ["ivife", "wife"], ["ivay", "way"], ["ivko", "who"], ["ioere", "were"],
  ["noio", "now"], ["slie", "she"], ["niglit", "night"], ["tlie", "the"], ["tliou", "thou"],
  ["roiind", "round"], ["oiF", "off"], ["oiFered", "offered"], ["wrould", "would"], ["wre", "we"], ["wili", "will"],
  ["whbse", "whose"], ["wandei'ings", "wanderings"], ["unmentionecl", "unmentioned"], ["surnanied", "surnamed"],
  ["sonin-law", "son-in-law"], ["passiou", "passion"], ["chd", "did"], ["chapiet", "chaplet"], ["atttends", "attends"],
  ["famiue", "famine"], ["eifeminate", "effeminate"], ["eceptre", "sceptre"], ["frst", "first"], ["hps", "lips"],
  ["h'is", "his"], ["mom", "morn"], ["eether", "æther"], ["countiy", "country"], ["powrer", "power"],
  ["frequentlv", "frequently"], ["onlv", "only"], ["expelTd", "expell'd"], ["wTas", "was"], ["wThich", "which"],
  ["wTorketh", "worketh"], ["wTalk", "walk"], ["saysT", "says"], ["swTans", "swans"], ["Kufinus", "Rufinus"],
  ["lulus", "Iulus"], ["Yesta", "Vesta"], ["Yestal", "Vestal"], ["Yenus", "Venus"], ["Fayour", "Favour"],
  ["hefore", "before"], ["Decern", "Decem"], ["Quern", "Quem"], ["palrn-fruit", "palm-fruit"],
  ["Laurenturn", "Laurentum"], ["Rhœteuni", "Rhœteum"],
  ["wrriters", "writers"], ["wrhich", "which"], ["wmo", "who"], ["whkh", "which"], ["wau", "was"], ["verv", "very"],
  ["tjie", "the"], ["thev", "they"], ["tfte", "the"], ["territorv", "territory"], ["tbat", "that"], ["staft", "staff"],
  ["probablv", "probably"], ["ovl", "oyl"], ["oi", "of"], ["llth", "11th"], ["llian", "Ilian"], ["liian", "Ilian"],
  ["huilding", "building"], ["hi0left", "his left"], ["hreshold", "threshold"], ["h imself", "himself"],
  ["othe*", "other"], ["palsi ed", "palsied"], ["pan tings", "pantings"], ["rohe", "robe"], ["Eemulus", "Remulus"],
  ["Homulus", "Romulus"], ["oif", "off"], ["towsi", "town"], ["nouses", "houses"], ["sens", "sons"],
  ["tern pie", "temple"], ["lite", "rite"], ["a3", "as"], ["wras", "was"], ["Areas", "Arcas"], ["Ædiies", "Ædiles"],
  ["foimed", "formed"], ["founff", "found"], ["eutirely", "entirely"], ["condenmest", "condemnest"],
  ["calied", "called"], ["gainecj", "gained"], ["distingushed", "distinguished"], ["gran test", "grantest"],
  ["faniily", "family"], ["assenible", "assemble"], ["bailiif", "bailiff"], ["appalhng", "appalling"],
  ["ancieut", "ancient"], ["aiidthe", "and the"], ["arncisus", "amcisus"], ["tabulse", "tabulæ"], ["ollse", "ollæ"], ["sediles", "ædiles"], ["Acheloiis", "Acheloüs"], ["Pirithoiis", "Pirithoüs"], ["Phineiis", "Phineüs"],
  // words run together by the OCR
  ["conceivedby", "conceived by"], ["baffledGod", "baffled God"], ["theLeucadian", "the Leucadian"],
  ["toLatium", "to Latium"], ["Ausoniawas", "Ausonia was"], ["Trinacriawas", "Trinacria was"],
  ["Gowerthus", "Gower thus"], ["rockyplaces", "rocky places"], ["firstmoney", "first money"],
  ["yellowwaters", "yellow waters"], ["myundertaking", "my undertaking"], ["ofiEneas", "of Æneas"],
  ["the^Ediles", "the Ædiles"],
  // a line-end "-" the OCR saw where the print has none ("may-|bring") …
  ["frequentlygiven", "frequently given"], ["maybring", "may bring"], ["storyis", "story is"],
  ["bringout", "bring out"], ["familyoccupying", "family occupying"], ["daypoured", "day poured"],
  // … and compounds broken at their own hyphen at a line end, which the join took for a break
  ["turretcrowned", "turret-crowned"], ["hornyfooted", "horny-footed"], ["cymbalbearing", "cymbal-bearing"],
  ["clubbearing", "club-bearing"], ["halfconsumed", "half-consumed"], ["suckingpig", "sucking-pig"],
  ["castingstone", "casting-stone"], ["seamonster", "sea-monster"], ["fostermother", "foster-mother"],
  ["palmdate", "palm-date"], ["woestricken", "woe-stricken"],
];
const wordsUsed = new Set<string>();
let VOCAB = new Map<string, number>();

/**
 * The print sets æ and œ as ligatures (Cæsar, Phœbus, Æneas), which the OCR reads as "ae", "se", "ce", "a?" … An
 * initial Æ / Œ ("iEneas", "^Etna", "JEolus", "(Eneus") is fixed wherever it comes; inside a word, only in these
 * names and words, all seen with the ligature (each must be found).
 */
const LIGS = [
  "Alphesibæa", "Amyclæ", "Aristæus", "Astræa", "Bovillæ", "Cælian", "Cælus", "Cæsar", "Cænin", "Celæn", "Cumæ",
  "Cytheræan", "Erythæa", "Esquiliæ", "Gætulian", "Græci", "Hæmon", "Hæmus", "Hymenæus", "Idæan", "Lilybæum",
  "Lernæan", "Linnæus", "Liviæ", "Lycæ", "Lyncæus", "Lænas", "Mænal", "Mæon", "Menætius", "Musæus", "Nævius",
  "Palæmon", "Palæst", "Panathenæa", "Pangæum", "Pagasæ", "Pæan", "Phædra", "Piræus", "Prænest", "Præstites",
  "Prætor", "prætor", "proprætor", "Quæstor", "Sapæans", "Sichæus", "Sigæum", "Symæthus", "Tænarus", "Tegeæa",
  "Tegæan", "Therapnæ", "Træzene", "Zanclæan", "prætexta", "præliares", "præpetes", "curiæ", "diræ",
  "stativæ", "vittæ", "Professæ", "Bœotia", "Cœus", "Eubœa", "Phœb", "Phœni", "Rhœte", "Tropœuchus",
];
const ligsUsed = new Set<string>();
function ligatures(s: string): string {
  s = s.replace(/(?<![A-Za-z])(?:iE|\^E|JE|jE|zE)(?=[a-z])/g, "Æ").replace(/(?<![A-Za-z])\(E(?=[a-z])/g, "Œ");
  for (const w of LIGS) {
    const alt = (c: string) => (c === "æ" ? "(?:ae|se|ce|cc|ee|cs|sa|a\\?|<e|<£)" : "(?:oe|ce|cc|ee)");
    const re = new RegExp(`(?<![A-Za-z])${[...w].map((c) => (c === "æ" || c === "œ" ? alt(c) : c)).join("")}`, "g");
    s = s.replace(re, () => (ligsUsed.add(w), w));
  }
  return s;
}
const fixUsed = new Set<string>();
function fixLine(l: L): string {
  let t = l.t;
  for (const [p, a, b] of FIXES) {
    if (p !== l.page || !t.includes(a)) continue;
    t = t.split(a).join(b);
    fixUsed.add(p + a);
  }
  return t;
}

const startsOnPage = new Map<number, number>();
/** The note numbers on each page (as read, and as counted), to tell a mark from a garbled quote. */
const pageNums = new Map<number, Set<number>>();
const marksOnPage = new Map<number, number>();

/** Footnote marks out of a text line: figures run on to a word ("festivals,1", "added12") or after a stop ("bark ; 4"). */
function dropMarks(l: L): string {
  let n = 0;
  const out = (m: string, a: string) => (n++, dbg.push(`mark ${l.page}: ${m}`), a);
  const t = l.t
    .replace(/^\d{1,2}$/, (m: string) => out(m, "")) // a mark the OCR read as a piece of its own
    .replace(/(^|[\s,;:("'])0(?=[,!]?(\s|$))/g, "$1O") // "0 Janus", "0 thou": the vocative O (no figure 0 stands alone in the text)
    .replace(/([a-z])\s1(?=\s+["'A-Z]|\s*$)/g, "$1!") // "Fly 1 Her breast": "!" read as "1" (a mark is never set off by a space after a word)
    .replace(/([A-Za-z])\/(\d)/g, "$1'$2") // "the air/2": a closing quote read as "/", then the mark
    // a closing double quote read as "55", "5'", "'5" or "5" ("begun.55 " I", "means,5' said I"), unless the page has
    // such a note
    .replace(/([,.;:!?])(55|5'|'5|5)(?=\s|$)/g, (m: string, a: string, q: string) =>
      pageNums.get(l.page)?.has(q === "55" ? 55 : 5) ? m : (dbg.push(`quote ${l.page}: ${m}`), `${a}"`))
    // a mark set off by a space, its first figure read as a letter ("Fortune S4 installed", "ministers l7 of")
    .replace(/(^|\s)[Sl][0-9](?=[\s,.;:!?]|$)/g, (m: string) => out(m, ""))
    // run on to a word or stop; the OCR reads some figures as letters ("1S", "l7", "S5", "62*", "6i", "*4")
    .replace(/([^\s\d])([0-9][0-9SIlOoi]?\*?|\*[0-9]|[SIl][0-9])(?=[\s,.;:!?'"’”)—-]|$)/g, out)
    // set off by a space after a stop ("bark ; 4", "Agnalia" 28"), or two figures after a word ("founder 1S")
    .replace(/([,.;:!?'"’”])\s([0-9][0-9SIlO]?\*?|[SIl][0-9]|\*[0-9])(?=[\s,.;:!?—-]|$)/g, out)
    .replace(/([a-z])\s([0-9][0-9SIlO]\*?|[SIl][0-9])(?=[\s,.;:!?—-]|$)/g, out);
  marksOnPage.set(l.page, (marksOnPage.get(l.page) ?? 0) + n);
  return t;
}

/** OCR habits: a closing quote read as "/", spaces before stops; misread words and the ligatures. */
function clean(s: string): string {
  s = ligatures(s)
    // an opening quote read as "*", "•", "■", "<", or as a lone "l" / "i" ("* Maius'", "l a lamb'"): no such word
    // stands alone in the text
    .replace(/(^|[\s(—])[*•■<\\]\s?(?=[A-Za-z])/g, "$1'")
    .replace(/(?<=[\s(,;:—])[li](?= [A-Za-z][^'\n]{0,80}')/g, "'")
    // the OCR's space after an opening quote
    .replace(/(^|[\s(—])(["'])\s+(?=[A-Za-z])/g, "$1$2");
  for (const [a, b] of WORDS) {
    const re = new RegExp(`(?<![A-Za-z])${a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z])`, "g");
    s = s.replace(re, () => (wordsUsed.add(a), b));
  }
  return s
    // a "*" is a line-end hyphen ("re* moved"), a closing quote ("the ' minister* here"), a damaged stop ("the
    // Latian nation* And") or a speck
    .replace(/\*(?=[.,;:'"\]])/g, "")
    .replace(/(['",])\*/g, "$1")
    .replace(/(\d)\*/g, "$1.") // "Ver. 170*"
    .replace(/\s[•■_](?=[\s.,;:]|$)/g, "") // specks
    .replace(/([A-Za-z.!?])\*( ?)(?=(\S?))/g, (m: string, a: string, sp: string, next: string, i: number, all: string) => {
      const q = all.lastIndexOf("'", i);
      const open = q >= 0 && i - q < 120 && /(^|[\s(—])$/.test(all.slice(0, q));
      if (open) return `${a}'${sp}`;
      if (/[a-z]/.test(a) && sp && /[a-z]/.test(next)) {
        const w = /[A-Za-z]+$/.exec(all.slice(0, i + 1))![0] + /^[a-z]+/.exec(all.slice(i + 2 + sp.length))![0];
        return (VOCAB.get(w.toLowerCase()) ?? 0) > 0 ? a : `${a}${sp}`;
      }
      return a === "." || !/[A-Z]/.test(next) ? `${a}${sp}` : `${a}.${sp}`;
    })
    .replace(/([A-Za-z])7(?=[\s,.;:]|$)/g, "$1'") // "'congii7": a closing quote read as "7"
    .replace(/(?<=[A-Za-z.,;:!?])\/(?=[\s,.;:!?)\]—-]|$)/g, "'")
    .replace(/\s+([,;:!?])/g, "$1")
    .replace(/\s+\./g, ".")
    .replace(/\s+/g, " ")
    .trim()
    // a footnote mark (or a speck) read as a full stop: a stop before a word in small letters ("suits to. be
    // pleaded", "Mount Pindus. which falls"), unless it ends an abbreviation; each place is in the debug dump
    // and was checked on the page images
    .replace(/(^|[\s(])\.(?=[A-Za-z])/g, "$1")
    // "l." (line) before a figure, read as "1." ("Book i. 1. 391"): the print has "l." in every such reference
    .replace(/(^|[\s(,])1\. (?=\d)/g, (m: string, a: string) => (dbg.push(`line-l: ${m}`), `${a}l. `))
    .replace(/([A-Za-zÀ-ÿ]+)\.(?= [a-z])/g, (m: string, w: string, i: number, all: string) => {
      if (isAbbrev(w)) return m;
      dbg.push(`stop: ${all.slice(Math.max(0, i - 30), i + 30)}`);
      return w;
    });
}

/**
 * Words whose stop may stand before a small letter: Riley's references ("Metam. book i. ver. 6", "a. u. c. 770",
 * "Nat. Hist. Book xix. c. 8", "1 oz. in weight", "the MSS. read") and book numbers in small roman figures.
 */
const ABBREV = new Set(["ver", "lib", "cap", "ch", "c", "s", "p", "l", "oz", "lb", "sat", "metam", "nat", "hist", "mss", "nem", "od", "idyll", "ecl", "hor", "b", "a", "u", "e", "i.e", "viz", "cp", "etc", "vol", "ep", "fr", "lin"]);
function isAbbrev(w: string): boolean {
  return ABBREV.has(w.toLowerCase()) || /^[ivxlc]+$/.test(w);
}

/** A note's lines → "Note. <catchword>.] — Ver. N. <text>"; its number (often misread) dropped; verse lines kept
 *  as lines. */
function noteText(g: L[], vocab: Map<string, number>): string {
  const left = Math.min(...g.map((l) => l.x0));
  const parts: string[][] = [[]];
  g.forEach((l, i) => {
    let t = i === 0 ? l.t.replace(/^\S{1,4}\s+/, "") : l.t;
    // a quoted verse line sits well in from its page's margin (left and right pages differ, so not the note's own)
    // (the OCR sometimes starts a prose line's box late, so it must also begin like a verse line: not lower case,
    // and not after a broken word)
    const verse = l.x0 - (l.m ?? left) >= 25 && !/^[a-z]/.test(l.t) && !(i > 0 && /-$/.test(g[i - 1].t));
    if (verse) {
      t = t.replace(/^[1l*]\s(?=[A-Z])/, "'");
      parts.push([t], []);
    } else parts[parts.length - 1].push(t);
  });
  const text = parts
    .filter((p) => p.length)
    .map((p) => clean(joinLines(p, vocab)))
    .join("\n");
  return `Note. ${noteHead(text)}`;
}

/**
 * A note's head in one form: "<catchword(s)>] — Ver. N." The OCR reads the "]" as "~\", "}", "J]", "1" …, the
 * "Ver." as "Yer.", "Vet.", "^ er." …; a few heads quote the Latin before "Ver." and are left as they are.
 */
function noteHead(t: string): string {
  if (/^[^\]]{1,150}\]\s*—\s*(?!Ver)['"■*]/.test(t)) return t;
  const m = /^(.{1,160}?)\s*[—~^-]*\s*["-]*\s*-?(?:V\s?e[rxtT]|Yer|Vvc|Yep|Vev|\^ ?er|\^ ?tx|"Ver)[.,]?\s*(?=\d)/.exec(t);
  if (!m) {
    dbg.push(`head left: ${t.slice(0, 80)}`);
    return t;
  }
  const c = m[1]
    .replace(/\s+$/, "")
    .replace(/(?:~\\|~\]|\]\.|[\]})]|\s[1!]|!)$/, "")
    .replace(/(?<=\.)\s*,$/, "")
    // the italic "]" is often read as a quote and the bracket ("The festivals."]", "account.']"); the print never
    // closes a catchword with a quote unless it opens one ("'Thalassio.'")
    .replace(/(?<=[A-Za-z.,!?])\s*['"’”]+\s*\]?$/, (q: string, i: number, all: string) => (/(^|\s)['"‘“]/.test(all) ? q : ""))
    .replace(/\]$/, "");
  return `${c}] — Ver. ${t.slice(m[0].length)}`;
}

/**
 * A note's first line: the (often misread) note number, the catchword(s), "]" and a dash ("12 Reached the gate.] —
 * Ver. 265."). The OCR reads the "]" as "~\", "}", "J", "1", ")" …, or loses it ("6 The lowest place. Ver. 21").
 * A bracket in the text itself ("' fero,' [to bear] ;") has no dash after it.
 */
const NOTE_START = /^\S{1,4}\s+[^\]]{1,130}?(?:[\]}\\~J]+\.?\s*(?:[—\-~^■•]|$)|[!1)]\.?\s*[—\-~^■•]|[.,'"~\\^]\s*[—~\\^-]+\s*["']?[VY]\s?e[rx][.,]|[.,]\s+[VY]e[rx][.,]\s*\d)/;

/** A footnote mark in the text: figures run on to a word ("festivals,1", "Panope75"). */
const MARK = /[a-z][,.;:!?'"’”]?\d{1,2}(?=[\s,.;:!?'"’”)—-]|$)/;

/**
 * Where the page's text ends and its footnotes begin: the first note start, less any lines above it that carry on a
 * note from the page before. Those are told by their small type, measured against this page's own text and notes:
 * line height where the two differ, else letters per point (the notes are set denser). Short lines (a paragraph's
 * last) say nothing either way; a tie keeps the line in the text.
 */
function splitNotes(ls: L[]): number {
  let k = ls.findIndex((l) => NOTE_START.test(l.t));
  if (k < 0) k = ls.length;
  const carry = CARRY.get(ls[0].page);
  if (carry) {
    const c = ls.findIndex((l) => l.t.startsWith(carry));
    if (c < 0 || c > k) throw new Error(`fasti: carried note not found on page ${ls[0].page}: ${carry}`);
    dbg.push(`carry ${ls[0].page}: (set) ${ls.slice(c, k).map((l) => l.t).join(" / ").slice(0, 300)}`);
    return c;
  }
  // width from the page's left margin: the OCR sometimes starts a line's box late ("harmed ; you, …" at 52, not 20)
  const left = mode(ls.map((l) => l.x0));
  const dens = (l: L) => (l.x1 - Math.min(l.x0, left) > 150 ? l.t.length / (l.x1 - Math.min(l.x0, left)) : NaN);
  const med = (xs: number[]) => (xs.length ? [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] : NaN);
  const top = ls.slice(0, Math.min(6, k));
  const under = ls.slice(k);
  const hText = med(top.map((l) => l.h));
  const hNote = under.length ? med(under.map((l) => l.h)) : 8;
  const dText = med(top.map(dens).filter((d) => !Number.isNaN(d)));
  const dNote = med(under.map(dens).filter((d) => !Number.isNaN(d)));
  const dCut = (Number.isNaN(dText) ? 0.235 : dText) / 2 + (Number.isNaN(dNote) ? 0.285 : dNote) / 2;
  const small = (l: L): number => {
    if (MARK.test(l.t)) return -1; // a footnote mark ("over.38", "Panope75"): the text
    if (hText - hNote >= 1) return l.h <= (hText + hNote) / 2 ? 1 : -1;
    const d = dens(l);
    return Number.isNaN(d) ? 0 : d > dCut ? 1 : -1;
  };
  let s = k;
  let best = Infinity;
  for (let c = 0; c <= k; c++) {
    let cost = 0;
    for (let j = 0; j < k; j++) {
      const v = small(ls[j]);
      if (j < c && v > 0) cost++;
      if (j >= c && v < 0) cost++;
    }
    if (cost < best || (cost === best && c > s)) [best, s] = [cost, c];
  }
  if (s < k) dbg.push(`carry ${ls[0].page}: ${s}/${k} cost ${best} h ${hText}/${hNote} d ${dText?.toFixed(3)}/${dNote?.toFixed(3)}: ${ls.slice(s, k).map((l) => l.t).join(" / ").slice(0, 300)}  <<< after: ${ls[s - 1]?.t ?? ""}`);
  return s;
}

/**
 * The notes of a book, checked: the printed numbers run 1–99 and start again, so the k-th note should carry
 * (k mod 99) + 1 (the OCR misreads some; a run of misses means a note lost or split), and the "Ver." line numbers
 * must not go backwards. Problems are printed; a note split or lost is fixed in NOTE_JOINS / the source tables.
 */
const problems: string[] = [];
function checkNotes(b: number, gs: L[][]) {
  let lastVer = 0;
  let miss = 0;
  gs.forEach((g, k) => {
    const want = (k % 99) + 1;
    const got = /^(\d{1,3})\s/.exec(g[0].t)?.[1];
    const ver = /[VY]\s?er[.,]?\s*(\d+)/.exec(g.map((l) => l.t).join(" "))?.[1];
    const nums = pageNums.get(g[0].page) ?? new Set<number>();
    nums.add(want);
    if (got) nums.add(Number(got));
    pageNums.set(g[0].page, nums);
    dbg.push(`note ${b + 1} ${k + 1} ${want} ${got ?? "-"} ${ver ?? "-"} p.${g[0].page}: ${g[0].t.slice(0, 50)}`);
    if (got && Number(got) !== want) miss++;
    else if (got) miss = 0;
    if (miss === 2) problems.push(`book ${b + 1} note ${k + 1} (want ${want}) p.${g[0].page}: ${g[0].t.slice(0, 60)}`);
    if (ver && Number(ver) < lastVer - 2) problems.push(`book ${b + 1} note ${k + 1} Ver. ${ver} after ${lastVer} p.${g[0].page}: ${g[0].t.slice(0, 60)}`);
    if (ver) lastVer = Math.max(lastVer, Number(ver));
  });
}

/** Note lines → one group per note. A note starts on an indented line (the run-on lines sit at the margin). */
function noteGroups(ls: L[], out: L[][], left: number) {
  for (const l of ls) {
    l.m = left;
    if (NOTE_START.test(l.t) && l.x0 - left >= 3) {
      out.push([l]);
      startsOnPage.set(l.page, (startsOnPage.get(l.page) ?? 0) + 1);
    } else if (out.length) out[out.length - 1].push(l);
  }
}

if (process.argv[1]?.endsWith("import-fasti.ts"))
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
