/**
 * Gap list, batch 4 (docs/missing-texts-gap-list.md): public-domain texts from traditions the site does not hold yet.
 *
 *   npx tsx scripts/import-gap-4.ts                (all)
 *   npx tsx scripts/import-gap-4.ts alvars         (some)
 *
 *   alvars    Hymns of the Alvars (J. S. M. Hooper, Heritage of India series, Calcutta: Association Press / London:
 *             Oxford University Press, 1929): the translations of Part II, ten hymns of the Tamil Vaishnava saints from
 *             the Nalayira Divya Prabandham (Periyalvar, Tirumangai, Kulasekaran, Andal, Nammalvar). Base: archive.org's
 *             OCR of the scan india.history.resource.88968, read line by line from its djvu.xml (one page the base OCR
 *             skipped, pdf 57, read by Windows' OCR from the same page image); each word settled by a vote of the OCR
 *             of four other scans of the 1929 printing; then every stanza read in full on the base scan's page images
 *             (ALVARS_READ). Hooper's introductions, his line before each stanza of the Tiruviruttam saying who speaks
 *             and in what situation, his comments after the stanzas, and the footnotes are left out.
 *   plotinus  Plotinus, the First Ennead (Stephen MacKenna, "Plotinus: The Ethical Treatises, being the treatises of
 *             the First Ennead with Porphyry's Life of Plotinus, and the Preller-Ritter extracts forming a conspectus
 *             of the Plotinian system", London: Philip Lee Warner for the Medici Society, 1917): the nine tractates
 *             only, each verse one of MacKenna's numbered sections (the standard Ennead.tractate.section reference),
 *             his paragraphs kept inside it. Base: archive.org's OCR of the scan plotinusethicalt0001step, from its
 *             djvu.xml; each word settled by a vote of the OCR of three other scans of the 1917 printing; then every
 *             section read in full on the page images (PLOTINUS_READ). Porphyry's Life, the prefaces, the extracts
 *             and the explanatory matter are left out.
 *   callaway  The Religious System of the Amazulu, Part I, "Unkulunkulu; or, The Tradition of Creation" (Henry
 *             Callaway, Springvale, Natal: J. A. Blair; London: Trübner, 1868; issued with Parts II-IV in 1870), pp. 1-82:
 *             the English column only, Callaway's translation of the accounts dictated to him in isiZulu, 26 accounts,
 *             each a chapter named for its narrator as the print signs it (or, where it is unsigned, as Callaway's remark
 *             names the speaker). Base: archive.org's OCR of the scan relamazulu00calluoft (the 1870 collected issue, in
 *             the Folk-Lore Society's 1884 binding of the same sheets), from its djvu.xml; each word settled by a vote of
 *             the English column of three other scans of the same sheets; then every paragraph read in full on the page
 *             images (CALLAWAY_READ). The isiZulu column, Callaway's own remarks between the accounts, the footnotes, the
 *             tables of descent, pp. 83-99 (his questions and informants' genealogies, set among his remarks) and the
 *             Appendix are left out.
 *
 * Raw downloads: data/raw/gap-4/ (scans/: the OCR files and base PDFs; img/<key>/pNNN.png: the page images the readers
 * used; <key>-doubts.txt and <key>-text.tsv: what the readers worked from). The prints' own misprints are kept as
 * printed; only the OCR's departures from the print are corrected, and damaged type is read as intended (listed in the
 * READ tables).
 * → data/texts/<work>/<version>/<book>/<n>.json
 */
import { writeFileSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { cached, resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";
import { englishVocab, keyOf } from "./lib/ocr-merge";
import { djvuLines, hyphenRule, lineWords, quotes, settle, tokens, type DLine, type Witness } from "./lib/ocr-settle";
import { winOcrPages } from "./lib/winocr";

const RAW = "gap-4";
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
const rightOf = (l: DLine) => Math.max(...l.boxes.map((b) => b[2]));
type Chapter = { title: string; verses: Verse[]; note?: string };

/** The hard checks every verse must pass before it is written. */
function check(where: string, t: string, oddQuotesOk = false) {
  if (/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\ufeff\ufffd]/.test(t)) throw new Error(`${where}: control or stray character: ${JSON.stringify(t.slice(0, 120))}`);
  if (!oddQuotesOk && (t.match(/"/g) ?? []).length % 2) throw new Error(`${where}: unbalanced double quotation marks: ${t.slice(0, 160)}`);
  if (!oddQuotesOk && /[“”]/.test(t) && (t.match(/“/g) ?? []).length !== (t.match(/”/g) ?? []).length) throw new Error(`${where}: unbalanced curly double quotation marks: ${t.slice(0, 160)}`);
  if (/\[\d+\]|_|\{\{|<\/?[a-z]+(?:\s+[a-z-]+=|\s*\/?>)|&[a-z]+;|\^|¶/.test(t)) throw new Error(`${where}: markup left: ${t.slice(0, 120)}`);
  // note figures left glued to a word or a stop
  if (/[a-z][,;:.!?'"]?\d|\d[a-z]/i.test(t.replace(/\b\d+(?:st|nd|rd|th)\b/g, ""))) throw new Error(`${where}: a figure stuck to a word (a note mark?): ${t.slice(0, 160)}`);
  // (one blank line inside a verse is allowed: a paragraph break inside a section)
  // (the print's spaced points of omission, ". . .", are not a stop set apart)
  if (/ {2}|^\s|\s$| [,;:.!?]|\n\n\n|^\n|\n$| \n|\n /.test(t.replace(/ ?\.(?: \.)+(?: (?=[,;:.]))?/g, "."))) throw new Error(`${where}: spacing: ${JSON.stringify(t.slice(0, 120))}`);
}

async function writeBook(work: string, version: string, book: string, chapters: Chapter[], expect?: number, oddQuotes = new Set<string>()) {
  if (expect !== undefined && chapters.length !== expect) throw new Error(`${work}/${book}: ${chapters.length} chapters, expected ${expect}`);
  for (const [i, c] of chapters.entries()) {
    if (!c.verses.length) throw new Error(`${work}/${book} ${i + 1}: empty`);
    for (const v of c.verses) check(`${work}/${book} ${i + 1}:${v.v}`, v.t, oddQuotes.has(`${i + 1}:${v.v}`));
  }
  // the allow-list must itself be true: every verse in it really is unbalanced
  for (const k of oddQuotes) {
    const [c, v] = k.split(":").map(Number);
    const x = chapters[c - 1]?.verses.find((y) => +y.v === v);
    if (!x || (x.t.match(/"/g) ?? []).length % 2 === 0) throw new Error(`${work}/${book} ${k}: listed as unbalanced in the print, but it is not`);
  }
  for (const [i, c] of chapters.entries()) await writeChapter(work, version, book, i + 1, c.verses, c.note, c.title);
  const words = chapters.reduce((n, c) => n + c.verses.reduce((m, v) => m + v.t.split(/\s+/).length, 0), 0);
  console.log(`${work.padEnd(22)} ${version.padEnd(18)} ${book.padEnd(20)} ${String(chapters.length).padStart(3)} chapters ${String(chapters.reduce((n, c) => n + c.verses.length, 0)).padStart(5)} verses ${String(words).padStart(7)} words`);
}

// ───────────────────────────── scans ─────────────────────────────

const iaUrl = (id: string, file: string) => `https://archive.org/download/${id}/${encodeURIComponent(file)}`;
const iaText = (id: string, file: string) => cached(`${RAW}/scans`, `${id}.txt`, iaUrl(id, file)).then((t) => t.replace(/\r/g, ""));
const iaXml = (id: string, file: string) => cached(`${RAW}/scans`, `${id}_djvu.xml`, iaUrl(id, file));
const rawPath = (...p: string[]) => path.join(ROOT, "data", "raw", RAW, ...p);

/** A line of the base reading that belongs to a verse: its key, and what joins it to the line before in that verse. */
type VLine = DLine & { key: string; sep?: string };

/** The base's lines settled word by word by the witnesses (scripts/lib/ocr-settle.ts); the unsettled → <name>-doubts.txt. */
async function settleLines(name: string, lines: VLine[], wits: { id: string; file: string; weight?: number; text?: string }[], lostHyphens = false) {
  const vocab = await englishVocab();
  const wtexts = await Promise.all(wits.map((w) => w.text ?? iaText(w.id, w.file)));
  if (lostHyphens) {
    // a word broken at a line's end whose hyphen the base OCR lost ("Unku" / "lunkulu"): put back where the joined
    // word stands whole in a witness or the dictionary
    const whole = new Set(wtexts.flatMap((t) => t.replace(/([A-Za-z])[-‐¬]\s*\n\s*(?=[a-z])/g, "$1").split(/\s+/).map(keyOf)));
    let n = 0;
    lines = lines.map((l, i) => {
      const nx = lines[i + 1];
      const a = /([A-Za-z]+)$/.exec(l.t)?.[1];
      const b = nx && nx.key === l.key ? /^([a-z]+)/.exec(nx.t)?.[1] : undefined;
      if (!a || !b || /[-‐¬]$/.test(l.t)) return l;
      const j = keyOf(a + b);
      if (whole.has(j) || (vocab.has(j) && !(vocab.has(keyOf(a)) && vocab.has(keyOf(b))))) {
        n++;
        return { ...l, t: `${l.t}-` };
      }
      return l;
    });
    console.log(`${name}: ${n} lost line-end hyphens put back`);
  }
  const join = hyphenRule(lines.map((l) => l.t).join("\n"), wtexts, vocab);
  const words = lineWords(lines.map((l) => ({ t: l.t, kind: l.key })), join);
  const witnesses: Witness[] = wits.map((w, k) => ({ name: w.id, words: tokens(wtexts[k], join), weight: w.weight }));
  const r = settle(words.map((x) => x.w), words.map((x) => lines[x.line].page), witnesses, vocab);
  console.log(`${name}: ${words.length} words; ${r.changed} settled by the vote, ${r.added} put in, ${r.dropped} left out, ${r.doubts.length} doubts`);
  const around = (i: number) => words.slice(Math.max(0, i - 5), i + 6).map((x, k) => (k === Math.min(5, i) ? `[${x.w}]` : x.w)).join(" ");
  await writeFile(
    rawPath(`${name}-doubts.txt`),
    r.doubts.map((d) => `${lines[words[d.at].line].key}\tpdf ${lines[words[d.at].line].page}\t${d.kind}\t${d.base} → ${d.chosen || "(left out)"}\t(${d.readings.join(" | ")})\t${around(d.at)}`).join("\n") + "\n",
  );
  const out = lines.map(() => [] as string[]);
  words.forEach((x, i) => out[x.line].push(...r.out[i]));
  return lines.map((l, i) => ({ ...l, t: out[i].join(" ").replace(/ +([,;:.!?])/g, "$1").trim() }));
}

/** Settled lines → verses (each line joined to the one before by its sep), with the pages each verse stands on. */
function gather(settled: VLine[], tidy: (t: string) => string) {
  const verses = new Map<string, string>();
  const pages = new Map<string, number[]>();
  for (const l of settled) {
    if (!l.t) continue;
    verses.set(l.key, verses.has(l.key) ? `${verses.get(l.key)}${l.sep ?? " "}${l.t}` : l.t);
    pages.set(l.key, [...(pages.get(l.key) ?? []), l.page]);
  }
  // a section or stanza number the vote put in from a witness, at a paragraph's end (the readers check every verse)
  let cut = 0;
  for (const [k, t] of verses)
    verses.set(
      k,
      tidy(t)
        .split("\n\n")
        .map((x) => x.replace(/ [\dIl]{1,2}[.,;:]$/, () => (cut++, "")))
        .join("\n\n"),
    );
  if (cut) console.log(`(${cut} stray section or stanza numbers taken off paragraph ends)`);
  return { verses, pages };
}
const tidyProse = (t: string) =>
  t
    .split("\n")
    .map((x) => quotes(x).replace(/ +([,;:.!?])/g, "$1").replace(/ ?— ?/g, "—").replace(/ {2,}/g, " ").trim())
    .join("\n");

/** What a dump shows for a verse's breaks: " / " a line break, " ¶ " a paragraph break. */
const shown = (t: string) => t.replace(/\n\n/g, " ¶ ").replace(/\n/g, " / ");

/**
 * Readings from the page images, one per line: "ref|as the vote left it|as printed" ("#" lines are notes; "\n" is a
 * line break, "\n\n" a paragraph break, "¦" a "|"). The old text must stand exactly once in the verse; "ref|=|text"
 * replaces the whole verse, "ref|-|" deletes it. Every row must be used.
 */
function applyRead(name: string, table: string, verses: Map<string, string>) {
  let n = 0;
  const failed: string[] = [];
  for (const row of table.split("\n")) {
    if (!row.trim() || row.startsWith("#")) continue;
    const [ref, bad, good] = row.split("|").map((x) => x.replace(/\\n/g, "\n").replace(/¦/g, "|"));
    if (good === undefined) throw new Error(`${name}: bad row ${row}`);
    if (bad === "+") {
      // a verse the parse missed, put in after the one named before the "+" (e.g. 9:3+1 after 9:3)
      if (verses.has(ref) || !ref.includes("+")) throw new Error(`${name}: bad insertion ${ref}`);
      const after = ref.replace(/\+\d+$/, (x) => (+x.slice(1) > 1 ? `+${+x.slice(1) - 1}` : ""));
      if (!verses.has(after)) throw new Error(`${name}: ${ref}: no verse ${after} to follow`);
      const all = [...verses];
      all.splice(all.findIndex(([k]) => k === after) + 1, 0, [ref, good]);
      verses.clear();
      for (const [k2, v2] of all) verses.set(k2, v2);
      n++;
      continue;
    }
    const t = verses.get(ref);
    if (t === undefined) throw new Error(`${name}: no verse ${ref}`);
    if (bad === "=") verses.set(ref, good);
    else if (bad === "-") {
      if (good) throw new Error(`${name} ${ref}: a deletion row has text`);
      verses.delete(ref);
    } else {
      const at = t.indexOf(bad);
      if (at < 0 || t.indexOf(bad, at + 1) >= 0) {
        failed.push(`${name} ${ref}: "${bad}" ${at < 0 ? "not found" : "found twice"} in: ${shown(t)}`);
        continue;
      }
      verses.set(ref, t.slice(0, at) + good + t.slice(at + bad.length));
    }
    n++;
  }
  if (failed.length) throw new Error(`${failed.length} rows did not apply:\n${failed.join("\n")}`);
  console.log(`${name}: ${n} readings from the page images`);
  writeFileSync(rawPath(`${name}-read.tsv`), [...verses].map(([ref, t]) => `${ref}\t${shown(t)}`).join("\n") + "\n");
}

/** A text dump for the readers: ref, PDF page(s), text. */
async function dump(name: string, verses: Map<string, string>, pages: Map<string, number[]>) {
  await writeFile(rawPath(`${name}-text.tsv`), [...verses].map(([ref, t]) => `${ref}\tpdf ${[...new Set(pages.get(ref) ?? [])].join(",")}\t${shown(t)}`).join("\n") + "\n");
}

/** Before the readers' table is filled, an import only writes the dumps. */
const unread = (table: string) => !table.split("\n").some((r) => r.trim() && !r.startsWith("#"));

/** Line spacing of the body type (median gap between neighbouring lines within the given band). */
const stepOf = (pages: DLine[][], lo: number, hi: number) =>
  median(pages.flatMap((ls) => { const s = ls.slice().sort((a, b) => a.top - b.top); return s.slice(1).map((l, k) => l.top - s[k].top); }).filter((d) => d > lo && d < hi));

/**
 * A page's lines in blocks (split where the space is over 1.25 lines); a block of two or more lines set closer than
 * the body type (median gap under 0.88 of it) is small type: notes, comments, footnotes.
 */
function smallType(ls: DLine[], step: number) {
  const small = new Set<DLine>();
  let block: DLine[] = [];
  const close = () => {
    if (block.length >= 2 && median(block.slice(1).map((l, k) => l.top - block[k].top)) < step * 0.88) for (const l of block) small.add(l);
    block = [];
  };
  for (const [k, l] of ls.entries()) {
    if (k > 0 && l.top - ls[k - 1].top > step * 1.25) close();
    block.push(l);
  }
  close();
  return small;
}

// ───────────────────────────── Hymns of the Alvars (Hooper) ─────────────────────────────

const ALVARS_BASE = { id: "india.history.resource.88968", xml: "88968_djvu.xml", pdf: "alvars-base.pdf" };
/** Other scans of the 1929 printing (each its own scan and OCR). (tdl.25073 has only a Tamil-script OCR: not used.) */
const ALVARS_WITS = [
  { id: "in.ernet.dli.2015.263144", file: "2015.263144.Hymns-Of_djvu.txt" },
  { id: "in.ernet.dli.2015.61342", file: "2015.61342.Hymns-Of-The-Alvars_djvu.txt" },
  { id: "hymnsofthealvars020204mbp", file: "hymnsofthealvars020204mbp_djvu.txt" },
  { id: "in.ernet.dli.2015.175562", file: "2015.175562.Hymns-Of-The-Alvars_djvu.txt" },
];
/**
 * The hymns, as the headings print them (Hooper: "The translator is responsible for the titles"): his title, then the poet
 * and poem with the print's marks (its l with two dots below, for the Tamil ḻ, is written l + U+0324).
 */
const ALVARS_HYMNS = [
  "I. A Hymn of Praise (Periyāl̤vār, Tiruppallāṇḍu)",
  "II. Little Kṛishṇa and the Moon (Periyāl̤vār, Tirumol̤i, I. 4)",
  "III. 'Lord, in the fulness of my might I would for Thee be strong' (Tirumaṅgai, Periya Tirumol̤i, I. 3)",
  "IV. 'Who shall deliver me from the body of this death?' (Tirumaṅgai, Periya Tirumol̤i, XI. 8)",
  "V. 'He condescends to them of low estate' (Tirumaṅgai, Periya Tirumol̤i, V. 8)",
  "VI. Renunciation (Kulasēkaran, Perumāl Tirumol̤i, C. 3)",
  "VII. 'The worldly hope men set their hearts upon Turns ashes . . .' (Kulasēkaran, Perumāl Tirumol̤i, C. 4)",
  "VIII. 'All my hope on Thee is stayed' (Kulasēkaran, Perumāl Tirumol̤i, C. 5)",
  "IX. The Maiden's Vow (Āṇḍāḷ, Tiruppāvai)",
  "X. Nammālvār, Tiruviruttam",
];
/** Hymns whose stanzas are set as verse lines (the rest are prose). */
const ALVARS_VERSE = new Set([1, 3, 4, 5, 6, 7, 8, 9, 10]);
/** The pages whose text the base OCR does not have (read by Windows' OCR from the base's own page image). */
const ALVARS_WINOCR = [57];
const ALVARS_READ = String.raw`
# Every stanza read in full on the page images of india.history.resource.88968 by two readers (hymns I-IX; hymn X).
# The print's diacritics put back; its own forms kept: "eveywhere" (IX 15), "though Thou will not" (VIII 6), "Nappinnāi",
# "Kēsavan" beside "Kēśavan", "Vēngaḍam" (II) beside "Vēṅgaḍam", "Srī" (I 2) beside "Śrī", "Bhūdēvī"/"Bhūdēvi", "closepacked",
# "they 'd", "who 's", "colour 's", and the accented "plungéd", "measuréd", "wreathéd". Broken type read as intended: "for,ever",
# "foi", "Stiil", "trom", "fain" (fair, X stanza 53, key 10:38). Stanza numbers: "ref|n=|N" as printed (Hooper numbers selected stanzas only).
# ── hymns I-IX (pdf 52-81): one reader. Turnover lines joined, lost first lines restored, stanza divisions mended
# (VI 4-5, VIII 3-4 and 6), the diacritics put back. Hymn I stanza 1 is printed as two prose paragraphs: two lines. ──
1:1|=|Reverence, reverence be unto thee, O thou mighty One, who didst overcome the Mallas, thou like to the sapphire in glory!\nInfinitely blest be the beauty of thy holy feet for many many years, for thousands of years, for crores of years, for ever!
1:2|=|All hail! Oh may no rift come 'twixt thy slaves and thee!\nAll hail to Srī, who dwells, thy lustre, on thy right!\nAll hail, the glorious discus in thy fair right hand!\nAll hail to Pañchajanyam sounding in the fight!
1:3|=|Take earth and odours, if to serve the Source of bliss\nYe wish: but we'll no worldlings have to join our crew!\nSeven generations without flaw, we sing 'All hail!'\nTo him who with his army Laṅkā's demons slew!
1:4|=|Ere to the evil place ye come,—oh haste,\nYe who would join us, come, resolve to break these bounds.\nOh, join the devotees who hymn Nārāyaṇ's name,\nOh haste, till town and country with your song resounds.
1:5|=|Ye who have been among Irudikeśan's slaves,\nThe Lord who into one the crowded hosts of yore\nGather'd and slew, demons and giants: leave the past,\nAnd hail his thousand names; oh come, his feet adore!
1:6|=|For generations seven, grandsire and sire, we do\nOur tasks aright: that we the evil eye may stay\nAll hail we sing to Hari, who his demon foe\nAt Tiruvōṇam's sacred eventide did slay.
1:7|=|All of our race will serve, our sign the discus red,\nGleaming more bright than fire, and sing all hail to him,\nLord of the discus, that, from all his thousand arms,\nMade flow the blood of Vāṇan in the struggle dim.
1:8|=|Him who the hooded snake's dread foe as standard bears,\nAnd even me makes pure in life, I hail! Oh sweet\nWere rice and ghi, betel in hand, unceasing rite,\nNecklet and ear-ring, sandal for the body meet!
1:9|=|'Tis we put on the golden robe thou takest off,\nEat thy bowl's orts, thy tulasi our coronal:\nWhere thou didst fix our task, 'tis done; now, hail to thee,\nCouch'd on thy snake, at Tiruvōṇam festival!
1:9|n=|9
1:10|=|Lord, when we call'd ourselves thy slaves, thou mad'st us free,\nAnd we have prosper'd; now to thee who that fair day\nAppear'dst, in Mathurā didst break the bow, and leap\nOn the five-hooded serpent's head, 'All hail!' we say.
1:11|=|I, who like Selva proud, of Kōṭṭiyūr, all fair,\nWith nought unfit, am, Tirumāl, of old thy slave,\nEcstatic sing thee, manifold in purity,\nNamonārāyaṇa! thy names, with meaning grave.
1:12|=|They who repeat these words of Vishṇu Chittar's song\nPraising the sacred Lord (Lord of the Bow, on high\nIn heaven), and feel their luck this year, round God shall throng\nAnd there, 'Namonārāyaṇa!' unceasing cry.
2:3|Vengadam|Vēngaḍam
2:5|Sridharan|Śrīdharan
2:6|make haste, and come 1 I|make haste, and come!
2:8|great Mai|great Māl
2:9|wouldst live, run hither joyously|wouldst live, run hither joyously!
3:1|feigned|feignéd
3:4|n=|4
3:5|tulasi|tuḷasī
4:1|=|Like tree that dwells on river bank\nI timid am\nLest in the pit of birth again\nI plungéd am.\nLord, who art smell and taste and touch\nAnd hearing . . . I have dared thus much!
4:2|=|Like sailors caught in midst of storm\nI timid am\nLest in the pit of birth again\nI plungéd am.\nLord of the Discus, though my word\nBe cause for wrath, let it be heard!
4:3|=|Like sharing hut with serpent-mate\nI timid am\nLest into doleful births again\nI plungéd am.\nLord of the lotus eyes, my mind\nConfus'd, no way to bear can find.
4:4|=|Like ant on firebrand blazing at both ends\nI timid am,\nLest wandering, into changeful births again\nI plungéd am.\nI bring to thee my melting heart:\nThou the Eternal Sovereign art!
4:5|=|Like pack of jackals caught in flood\nI timid am,\nLest into pit of destined woe\nI plungéd am,\nEternal Sovereign, by thy hand\nThrust in, with all abatement bann'd.
4:6|=|The worm within the neem eats nought\nSave neem alone.\nThy rosy feet thy servant I\nWill love alone,\nThou Light Supreme, on serpent bed,\nWho waning moon deliveréd!
4:1|n=|1
4:2|n=|2
4:3|n=|3
4:4|n=|4
4:5|n=|5
5:1|=|Thou didst not call him dull, or foe to life,\nOr low of caste, but pitiedst him,\nOn him thy kindly grace didst pour, and say:\n'She with the shy deer's modest glance\nThy friend is—and my brother thine'; and when\nHe would not stay behind, for joy,\n'Thou art my friend: stay here!' thou saidst. Such words\nSo fit my heart that I have found\nThy feet, thou with the colour of the seas,\nLord of Śrīraṅgam with its beauteous trees.
5:2|Srirahgam|Śrīraṅgam
5:3|=|When gathering lotus in a beauteous pool\nBy groves of fragrant flowers girt,\nThe elephant by mighty crocodile\nWas seized, so that its end was nigh:\nHe thought upon the shelter of thy feet . . .\nKnowing the mighty wrath thou hadst,\nSuch that the life of that beast, cruel-mouthed,\nWas shaken, I, too, come to thee,\nThy slave, the refuge of thy feet I seize,\nLord of Śrīraṅgam with its beauteous trees.
5:4|Srirahgam|Śrīraṅgam
5:5|=|The son of that great sage who learnéd was\nIn the eternal Vedas four,\nFeared cruel Yama who esteemed him not,\nAnd thy protection claimed: thou wast\nHis refuge, nor didst leave him after thou\nHadst raged at Kāla merciless.\nThat the great grace thou further purposed him\n—Never to leave thy sacred feet—\nMay also come to me, thy feet I seize,\nLord of Śrīraṅgam with its beauteous trees.
5:6|=|A Brahmin who aforetime gave to thee\nThe Truth for repetition, and\nThe birth of sacred thread, besought of thee:\n'I know not where my darling son\nIs hidden. Thou dost know. Oh, give him me!'\nThou with thy flawless truth didst cure\nThe lack for which he prayed to thee—didst give\nHim back his little one. And so\nI come; the refuge of thy feet I seize,\nLord of Śrīraṅgam with its beauteous trees.
5:7|=|A Brahmin, adept in the Vedic truth,\nCalled on thee: 'Sire, I seek thy feet.\nMy wife her children dear has never seen\nSince they were born; a cruel god\nHas taken them and hidden them away.'\nIn presence of his enemies\nThou showedst kindly grace; didst say to him\n'These are thy children,' and didst give\nThem back. And so I come; thy feet I seize,\nLord of Śrīraṅgam with its beauteous trees.
6:1|=|No kinship with this world have I\nWhich takes for true the life that is not true.\n'For thee alone my passion burns,' I cry,\n'Raṅgan, my Lord!'
6:2|=|No kinship with this world have I—\nWith throngs of maidens slim of waist:\nWith joy and love I rise for one alone, and cry\n'Raṅgan, my Lord!'
6:3|=|No kinship have I with the devotees\nOf Māran with the cruel bow!\nBut mad for Raṅgan's wreathéd breasts am I,\nNārāyaṇan, Eternal, Hell's dread Foe!
6:4|=|No kinship with this world have I,\nRejoicing in its round of food and fine array!\nLo, I am mad for Raṅgan, him whose mouth\nDrained through her breasts the ogress' life away.
6:5|=|No kinship have I with the men who choose\nThe evil when the good unmixed is there.\nMad am I for the First, the Cowherd Groom\nOf her who sprang from out the lotus fair.
6:6|=|Cast out by red-eyed Vishṇu is the mind\nThat clung on every side to every one:\n'Father, forsaken are they all, and I\nWith love for Raṅgan, for my Lord, fordone.'
6:7|=|No harm shall touch the man who mighty stands\nIn these the songs the Konkan king has sung—\nGreat in his lonely frenzy for the feet\nOf Raṅgan with the discus in his hands!
6:1|n=|1
6:2|n=|2
6:3|n=|3
6:4|n=|4
6:5|n=|6
7:1|=|Flesh-pampering birth in body's not for me\nUnless his slave I be,\nWho tamed the seven bulls. Oh, as a crane\nMay I be born again,\nWhose home is in Konēri upon Vēṅgaḍam,\nOf him who in his left hand holds the conch.
7:2|=|The wealth which rules in heaven is not for me,\nWith galaxy\nOf nymphs with charms immortal; on the earth\nNo kingship! May the birth\nThat is my lot be as a fish within the springs\nOf Tiruvēṅgaḍam, with groves of honeyed flowers!
7:3|=|Entrance into Vaikunṭha's portals high\n—Hard to be entered by\nHim of the thickly matted hair, and Brahm\nAnd Indra, come\nClose pressing—I would gain, holding the golden bowl\nFor Vēṅgaḍ's king to spit in, lightning discus-armed!
7:4|=|Where humming beetles sing their song I'd be\nA champak tree,\nStanding at Tiruvēṅgaḍam, that I\nThe feet might spy\nOf him, mysterious Lord, who slumbers in the cool\nMilk-sea, all tossing with its waves of coral bright!
7:5|=|I will not know the wealth men celebrate—\nTo sit as lord, in state,\nO'er kings, 'neath white umbrella like full moon\nWhich rules the sky. My boon\nBe rather thoughts which like Kānāṛu river flow\nOn hill of Vēṅgaḍam with groves of honeyed flowers.
7:6|=|'Mid Vēṅgaḍam's cool scented groves I'd fain\nMy stand maintain—\nA road upon his hill who—Vēd-revealed—\nHimself fulfilled\nThe penance duly done by him with crescent moon\nIn matted hair, by Brahma and by Indra!
7:7|=|O Tirumāl, who banishest strong deeds\nThat grow like weeds,\nO mighty lord of Vēṅgaḍam, that I\nThy coral lips might see, and lie,\nA step, at threshold of thy temple, for thy slaves\nAnd heavenly ones, and beauteous nymphs to pass across!
7:8|=|If 'neath that canopy which rules above\nI might attain the love\nOf Urvasi with girdle of fine gold,\nTo it I'm cold.\nOh to be anything at all on Vēṅgaḍam,\nThe golden hill of him with lips of coral red!
7:4|n=|4
7:5|n=|7
7:6|n=|8
7:7|n=|9
8:1|=|If Thou wilt not my portion'd grief dispel,\nI have no hope but Thee,\nVitṛuvakōḍu's Lord,\nGirt with its groves of flowers with fragrant smell.\nI'm like a babe, which weeps, yet thinks of mother's grace,\nThough she with anger fierce has thrust it from her face.
8:2|=|Girt on all sides by walls that heaven touch,\nVitṛuvakōḍu's Lord,\nE'en like a well-born girl\nWho only knows her husband, though deeds such\nAs men may mock her lover does, so will I sing,\nThough thou'lt not be my Lord, Thy anklets tinkling.
8:3|=|Surrounded by wide lands which fishes see,\nVitṛuvakōḍu's Lord,\nE'en if Thou wilt not look\nOn me, I have no other hold but Thee—\nLike subjects looking to the rod of wreathéd king,\nThough he regards them not and works deeds harrowing.
8:3+1|+|Though by illusion from Thee woe I have\nWithout a remedy,\nVitṛuvakōḍu's Lord,\nAt Thy grace only will I look, Thy slave,\nLike a sick man, who, though physician cut with knife\nAnd brand, yet loves him with a love as long as life.
8:3+1|n=|4
8:4|=|Slayer of elephant great and fierce of eye\nVitṛuvakōḍu's Lord,\nWhere shall I go and live?\nSave for Thy feet, like a great bird am I\nWhich goes around and sees no shore and comes at last\nBack o'er the tossing sea and perches on ship's mast!
8:4|n=|5
8:5|=|Though red fire comes itself and makes fierce heat,\nThe lotus red blooms not\nSave for the fierce-rayed one\nWho in the lofty heavens has his seat.\nVitṛuvakōḍu's Lord, though Thou will not remove\nMy woe, my heart melts not save at Thy boundless love.
8:5|n=|6
8:6|-|
8:7|=|E'en when forgotten wholly by the sky\nThe green crops only look,\n(Vitṛuvakōḍu's Lord!)\nAt the great black clouds as they rise. So I,\nThy servant, more and more will set my mind on Thee,\nThough Thou wilt not remove my human misery.
8:7|n=|7
8:8|=|With gathered waters all the streams ashine\nMust spread abroad and run\nAnd enter the deep sea\nAnd cannot stand outside. So refuge mine,\nSave in the shining bliss of entering Thee, is none,\nVitṛuvakōḍu's Lord, thick cloud-hued, virtuous one!
8:8|n=|8
9:1|n=|1
9:2|n=|2
9:3|n=|3
9:7|n=|7
9:1|=|Now 'tis the fair full moon of Mārgaḷi,\nWill ye go bathe, ye girls all fitly dight,\nYe maidens rich of plenteous Āypāḍi\nBent on your vow? For all the world to praise,\nHe, son of Nandagōpāl with sharp sword\nFierce toiling; fair-eyed Yaśōd's lion-whelp:\nHe with the body dark and eyes of red,\nWith face like to the rays of sun and moon:\nNārāyaṇan,—he freely will on us\nThe drum bestow. Ah, Ēlōrembāvāy!
9:2|=|Harken, ye happy dwellers in the world,\nThe deeds that we must do to keep our vow,\nSinging the feet of him, the Lord supreme,\nWho sleeps upon the hooded snake within\nThe sea of milk. Bathing at break of day\nNor ghi nor milk we'll eat; we will not paint\nOur eyes with black; flowers shall not deck our hair;\nNo deeds unfit we'll do; no evil words\nWe'll speak, but give kind alms, and muse with joy\nUpon this way. Ah, Ēlōrembāvāy!
9:3|=|If as we sing the name of him supreme\nWho measuréd the mighty world, we bathe,\nAnd say 'tis for our vow; three rains each month\nWill fall throughout the land, and bring no harm,\nWhile kayal fishes leap amid the great\nRed swelling grain, and in the lily bud\nThe lovely bees shall slumber. Generous,\nGreat cows shall flood the bowls with milk, as soon\nAs we their udders press; unfailing wealth\nShall fill the land. Ah, Ēlōrembāvāy!
9:4|=|Great as the sea, O Lord of rain, stint nought:\nEnter the deep and drink and fill thyself;\nThen rise on high, with body growing black\nLike to the form of the Primeval One;\nFlashing like disc in Padmanābhan's hand—\nHis, of the fair broad shoulders!—like the conch\nThundering, rain on earth like pelting darts\nShot from relentless Śārṅgam, so that it\nMay prosper, and we too, who happy bathe\nIn Mārgaḷi. Ah, Ēlōrembāvāy!
9:5|=|When thus all pure we come, strewing fair flowers,\nAdoring, and with songs upon our lips,\nAnd meditating in our hearts on him—\nMāyan, the child of Northern Mathurā:\nThe Ruler of great Jumna's sacred stream:\nThe shining lamp which in the shepherd caste\nAppeared: Dāmōdaran, who brightly lit\nHis mother's womb—faults past and faults to come\nCease, like to cotton that within the fire\nFlames into dust. Ah, Ēlōrembāvāy!
9:6|=|Lo, birds are singing! and hast thou not heard?—\nHeard the white shell's deep sounding in the shrine\nOf the Bird's Lord? Child, wilt thou not arise?\nSages and Yogis (holding in their hearts\nHim who drained poison from the she-ghoul's breast\nLifted his foot and so false Sakadam\nConfounded and destroyed—who takes his rest\nUpon the serpent in the Flood) have risen\nMeekly, and in their hearts rejoice at sound\nOf Hari's name. Ah, Ēlōrembāvāy!
9:7|=|Hast thou not heard the twittering everywhere,\nAnd sound of Ānaichāttan's mingling voice,\nO simple maid? Hast thou not heard the sound\nOf churning buttermilk, while dairymaids\nWith fragrant hair their tinkling necklets toss\nFrom side to side? Child, of the maidens queen,\nStill dost thou lie, when thou hast heard the song\nTo him, Nārāyaṇan? to Kēśavan?\nOh, thou who mistress of the country art,\nOpen, I pray! Ah! Ēlōrembāvāy!
9:8|=|Cousin, on drowsy cushions fast asleep,\nIn brightly jewelled hall, with lamp alight\nAnd incense rising—now unloose the bars\nOf thy bejewelled doors! O aunt of mine!\nWilt thou not rouse her? is thy daughter dumb?\nOr is she deaf? Is it a slumber light,\nOr through some incantation does she lie\nIn the deep sleep of stupor, while aloud\nWe cry great Māyan, Māthavan, Vaikunṭh,\nThe many names? Ah, Ēlōrembāvāy!
9:9|=|Thou golden tendril of the blameless herds,\nWho many a time did milk the youngling cows\nAnd mighty were in fight to bring to nought\nThe power of foes! Fair as a serpent, thou,—\nBright as the peacock, come! From every side\nAll thy girl friends are come and crowd thy courts\nTo sing the name of the cloud-coloured One . . .\nAh, wealthy lady, still thou stirrest not,\nStill speakest not? What is the value of\nThis sleep of thine? Ah, Ēlōrembāvāy!
9:10|=|O little sister of the wealthy lord\nOf lowing milch-cows, yearning for their calves\nSo that the milk from out their udders flows\nTill all the house is drenched and turned to mud:\nDew falling on our heads, we at thy gate\nSing our heart's darling, who in anger slew\nThe Lord of Laṅkā in the South; but thou\nRemainest dumb; e'en still thou dost not rise.\nWhat a great sleep is this, when all among\nThe household know! Ah, Ēlōrembāvāy!
9:11|=|Lo, how within your garden pool behind,\nThe water-lily blossoms red, and how\nThe āmbal shrinks! Ascetics, in their robes\nOf saffron, and with teeth all white, have gone\nTo sound the conch within their sacred shrine.\nO lady, who didst promise that betimes\nThou wouldst rouse us, thyself art not yet risen.\nShameless, all tongue! We sing to him who wields\nIn his great hands the conch and discus, him\nLotus-eyed! Ah, Ēlōrembāvāy!
9:12|=|'Young parrot, dearest, art thou sleeping yet?'\n'Be still! Call me no more, ye girls; I come.'\n'Thy promises and thy sharp tongue we know\nOf old!' 'Sharp-tongued yourselves, oh let me be!'\n'Oh quickly come! What other claims hast thou?'\n'But have all come?' 'Come? yes; thou too must come\nAnd count thyself among our band, and sing\nHim who the mighty one did slay, himself\nMighty to bring to nought his doughty foes,\nMysterious Lord! Ah, Ēlōrembāvāy!
9:13|=|Warden of our lord Nandagōpan's house,\nGuard of the gate all decked with streaming flags,\nOpen the jewelled portals! Yesterday\nThe Lord of Mystery, like to a gem,\nPromised a drum for us young shepherd girls\nTo beat—We in our purity have come\nThat we may sing to rouse him from his sleep.\nDeny us not our purpose with thy word,\nBut oh, do thou, we pray thee, open now\nThe well-barred door! Ah, Ēlōrembāvāy!
9:14|=|O Nandagōpan, lord who graciously\nDost raiment, water, rice, bestow on us,\nArise! And thou, our lady, Yaśōdā,\nQueen among all the slender-waisted ones,\nAnd glory of our tribe, arise! Sleep not!\nAwake, awake, King of the gods, who pierced\nThe sky, and, swelling, measured out the world;\nArise! And dear lad, Bāladēva, thou\nWith golden anklets on thy feet, asleep,\nAnd thy young brother! Ah, Ēlōrembāvāy!
9:15|=|Daughter of Nandagōpāl, who is like\nA lusty elephant, who fleeth not,\nWith shoulders strong: Nappinnāi, thou with hair\nDiffusing fragrance, open thou the door!\nCome see how eveywhere the cocks are crowing,\nAnd in the māthavi bower the Kuyil sweet\nRepeats its song.—Thou with a ball in hand,\nCome, gaily open, with thy lotus hands\nAnd tinkling bangles fair, that we may sing\nThy cousin's name! Ah, Ēlōrembāvāy!
9:16|=|Thou who art strong to make them brave in fight,\nGoing before the three and thirty gods,\nAwake from out thy sleep! Thou who art just,\nThou who art mighty, thou, O faultless one,\nWho burnest up thy foes, awake from sleep!\nO Lady Nappinnāi, with tender breasts\nLike unto little cups, with lips of red\nAnd slender waist, Lakshmi, awake from sleep!\nProffer thy bridegroom fans and mirrors now,\nAnd let us bathe! Ah, Ēlōrembāvāy!
9:17|=|Son of the mighty lord of fruitful cows\nWhich milk unceasing pour, so that the bowls\nHeld to receive it froth and overflow:\nThou who possessest knowledge, Lord of Strength,\nThou great one, thou the sun, where in this world\nThou standest visible: arise from sleep!\nAs foes, whose strength before thee all is gone,\nCome humbly to thy gates, and at thy feet\nObeisance do, so we to adore thee come,\nAnd sing our praise! Ah, Ēlōrembāvāy!
9:18|=|Like monarchs of the beautiful great world\nWho come with broken pride up to thy couch\nIn a great company, we crowd to thee!\nLittle by little will not thy red eyes\nOpen upon us—like to lotus flowers\nFashioned on tinkling anklets? If on us\nThou wilt but glance, with both thy beauteous eyes\nLike to the rising of the moon and sun,\nThe curse that rests upon us is removed—\nIf thou but glance! Ah, Ēlōrembāvāy!
9:19|=|As a fierce lion, which throughout the rains\nWithin his mountain lair has lain asleep,\nAwakes, and flashes fire from his eye,\nAnd angrily with bristling mane he moves\nAll of his body, shakes himself and stands\nUpright, and roars, and lordly issues forth:\nSo thou who flowerlike art, come graciously\nForth from thy shrine; in grace, upon thy throne\nOf cunning craftsmanship, search out the cause\nThat brings us here. Ah, Ēlōrembāvāy!
9:20|=|Thou, born one woman's son, and in one night\nConceal'd and rearéd as another's child,\nThou mighty Māl who wast as very fire\nIn Kaṁsa's heart stirred unendurably;\nThwarting the evil purpose that he plann'd:\nWith longing after thee we've come, and if\nThe drum thou but bestow, then we will sing\nThy bounty, that is worthy Lakshmi's self,\nSing too thy might; and all our trouble gone\nWe will rejoice! Ah, Ēlōrembāvāy!
9:21|=|Gōvinda, whose nobility is such\nAs conquers e'en thy foes, by singing thee\nWith the drum, what is the glory that we gain\nBy the prize that all the country deems a boon?\nMany a jewel we put on—bracelets\nWristlets and armlets, flowerlike ornaments\nFor ears, and anklets; beauteous robes we wear.\nThereafter, plenteous meals of rice with milk,\nAnd elbow-deep in ghī!—In company\nWith thee, what bliss! Ah, Ēlōrembāvāy!
9:22|=|After the cows we to the jungle go\nAnd eat there—cowherds knowing nought are we,\nAnd yet how great the boon we have, that thou\nWast born among us! Thou who lackest nought,\nGōvinda, kinship that we have with thee\nHere in this place can never cease!—If through\nOur love we call thee baby names, in grace\nDo not be wroth, for we,—like children,—we\nKnow nought—O Lord, wilt thou not grant to us\nThe drum we ask? Ah, Ēlōrembāvāy!
9:23|=|Dost ask the boon for which at earliest dawn\nWe come to give obeisance and to praise\nThy golden lotus feet? It is not fit that thou\n—Born in the tribe that lives by herding cows—\nWithdraw, rejecting us who fain would serve.\nTo gain the drum, not for today alone\nHave we become thy slaves; but, Gōvinda,\nFor aye, for sevenfold births! Only to thee\nWe'll service give; from us do thou remove\nAll other loves. Ah, Ēlōrembāvāy!
9:24|=|To Māthavan who churned the navied deep,\nTo Kēsavan, the moon-faced jewelled maids\nWent and obeisance did, and gained their drum!\nThis wreath, these thirty (sung in classic verse\nBy Gōḍai, Puduvai Pattarpiran's,\nWith cool fresh lotus garlands) they who say\nUnfailing, everywhere shall gain from Māl\n(His arms like mountains four, his face kind-eyed,\nAnd wealthy Lakshmi by him) sacred grace,\nAnd bliss enjoy! Ah, Ēlōrembāvāy!
# ── hymn X, the Tiruviruttam (pdf 86-115): one reader; four stanzas the parse missed (11, 28, 45, 52) put in ──
10:2|Kannan|Kaṇṇan
10:3|=|Will't stay or come again, my lonely heart\n(Which has pursued the bird flame-angry, driven\nBy the lord of tuḷasī, arm'd with fatal wheel,\nWhom gods adore!)—The piping cowherds' girl,\nBhūdēvī, Śrī, his shadows, it perceives!
10:4|=|Wind that art tuḷasī-poisoned, blowing thoughts\nOf him who drain'd the traitress demon's breast,\nOh, shame to come and fill with trembling me,—\nMe, whom his bird ere now of her one heart\nHas reft! No heart for tuḷasī remains.
10:5|lo'|lorn
10:5|tulasi|tuḷasī
10:6|Tirumal|Tirumāl
10:7|Vishnu's|Vishṇu's
10:7|say deer's eyes,|shy deer's eyes.
10:7+1|+|Oh rare the vision of today! Thou maid\nThat givest bliss like Kaṇṇan's heaven, I say\n'He that seeks wealth must needs go far'—and lo!\nThy fish-like eyes, large as a hand, with pearls\nAshine, and gold, a ransom for the world!
10:7+1|n=|11
10:8|Kannan's tulasi|Kaṇṇan's tuḷasī
10:9|=|This cleaving lance, this beauteous Sēl . . . they leap\nUpon my life, and leave it not: they flash\nLustre of Māṛan's shafts: they 'd match his sky\nWhose form gives forth the sapphire's flame. Are these,\nThese Kayal plump, thine eyes, thou goddess-like?
10:10|Kannan's|Kaṇṇan's
10:11|Perumal|Perumāl
10:12|=|The sky has gripped the sea and risen: the sea\nIn turn has taken hold of sky. Is this\nThat time when ocean seizes Kaṇṇan's earth\nAnd heaven and rises high, or but the time\nOf showers? . . . Her tears are flowing like the sea.
10:13|pure?|pure?'
10:13|tulasi|tuḷasī
10:14|=|Her pain is from a god exceeding great\n—From no slight god who lists to wheedling words!\nYou with the trident, stop! Ye mothers, hark!\nNaming his name who swallow'd the seven worlds\nGarland her head with fair, cool tuḷasī.
10:16|=|What will befall my girl with bracelets fair\nWith tearful eyes like gleaming kayal big,\nWho wanders with a secret pain at heart\nFor blooms of tuḷasī fresh from the Bird's Lord,\nWho with that hill protected flocks in storm?
10:17|=|What in this world will tuḷasī not do\n(Plant of the king; the king of mighty gods,\nLord of all heavenly ones, our lord!) since it\nHas loos'd my bracelet and has crooked turn'd\nThe rod that rules o'er Kaṇṇan's earth and heaven?
10:18|=|O golden girl, the barren land is past,\nSpat out as refuse when the lord of heat\nChewed dry the lands; Vehka is nigh, of him\nWhom heavenly ones adore, their feet on earth:\nAnd there,—sweet groves, wealth for all barrenness!
10:18+1|+|Tuḷasī has stol'n my bracelets: let them go!\nBut now a breeze stalks feeling for my bloom . . .\nŚrīraṅgam's lord (where waves play, so that shells\nAre pecked not by the sharp-beaked birds), show grace!\nIn olden days were ever hearts so sad?
10:18+1|n=|28
10:19|gone with their his Alas!|gone with their hens—Alas!
10:19|Vishnu,|Vishṇu,
10:20|Kannan|Kaṇṇan
10:20|ask it Sir|ask it 'Sir
10:21|=|The clouds that take their way till lightnings flash\nOn pinnacles of strong-based Vēṅgaḍam\nWith lightning back of gold and precious stones,\nRefuse me when I ask them bear my word . . .\nWould they, if asked, my head beneath their feet?
10:22|=|Tell me, ye clouds, how have ye won the means\nThat ye are thus like Tirumāl's blest form?\nBearing good water for protecting life,\nYe range through all the sky. Such penance, sure,\nAs makes your bodies ache, has won this grace!
10:23|destroy 'st|destroy'st
10:24|=|'The rings have spoilt it all!' she pettish cries\nAnd spurns the rings with angry little feet—\nHer heart is on a garland set, of cool\nFair tuḷasī, full of thy unfading blooms. . . .\nO Māl, I know not what to do for her.
10:25|tulasi of Mai|tuḷasī of Māl
10:26|=|E'en in this age-long time of so-called night\nWhen men must grope, he pities not that she\nStands in her deep immitigable grief\nNaming his tuḷasī—Ah, his cruelties,\nWho once destroyéd Laṅkā's crowded halls!
10:27|Kannan's|Kaṇṇan's
10:28|=|Is it by penance, passing by rough ground,\nYour stems' strength entering pools, and standing there\nFor days, that ye have won, blue flowers, the hue\nOf sprightly Perumān, who pot-dance danced\nAnd, earth and heaven a-tremble, strode the worlds?
10:31|=|Like pools of soft-stemmed lotus, as they lie\nA-bloom, on one side, bent by blasts, they shine\n—My lord's great eyes—on me, who at the sky\nGazing, bow at his feet, who seems to say\n'For my stride, earth and heaven do not suffice!'
10:33+1|+|Peace, timid heart! The boar with lotus eyes\nIn that time perilous gazed steadily\nOn us: have others such a bond? Of old\nWe companied with him. Oh say, can births\nThat men beset, come near to us again?
10:33+1|n=|45
10:34|messages|messages!
10:35|=|The feeble insect showing in a sore\nThere goes its way: what knows it of the world?\n—Or I of cunning Māl's deceitful words\nWhich made me, shameless, speak of him? Always\nA lizard's chirps have been a valued word!
10:36|=|Drive, charioteer, that paleness may not touch\nThe glowing lustre of the bright-browed girl!\nSwiftly our car must reach the mountain where\nBees hum and streams descend like white pearl wreaths\nUpon the lofty crown of heaven's lord.
10:37|=|The sea, that could not nectar win again,\n—Got by the lord of mystery, 'mid tossing waves\nWith hill for churning-rod, serpent for rope—\nJoins with sweet tuḷasī—clamours for its right\nIn shells which seamen gave me for a price!
10:37+1|+|When shyly, lotus-lipped with rain-cool eyes,\nCall'd by dark ocean, by its white waves led,\nŚrī climbed the serpent couch, Bhūdēvi wept:\nCried in high heaven 'Cruel Tirumāl!'\nWhile tears rained rivers on those hills, her breasts.
10:37+1|n=|52
10:38|=|The pain of her with girdled breasts is good—\nFrom love of the glory of the heavenly lord!\nFan her with garlands of fair tuḷasī\nDivinely cool, or with a leaf of it,\nA twig, its root—e'en dust wherein it grows!
10:39|=|Beetles, who'll take me to the flowery feet\nOf him who stole and ate the ghī, and did\nSuch deeds as men may blame, my lord, and heaven's,\nFly with your whirring wings (easy your way\nTo heaven!) tell me what ye will say, and go!
10:40|ve won|we've won
10:40|tulasi's|tuḷasī's
10:41|Kannan's|Kaṇṇan's
10:42|Overshadowing|O'ershadowing
10:43|=|This child of sinful me, with well-formed teeth,\nRound breasts and rosy mouth, keeps saying 'These\nFair nights eternal are as my desire\nFor tuḷasī! O Lord of great rich plains\nWith swelling sea, O Madhusūdana!'
10:44|=|Breasts not yet full, and short her tresses soft;\nSkirt loose about the waist; with prattling tongue\nAnd innocent eyes: (so that one says 'The world\nA price for these!')—is't right that she repeats\n'Is Vēṅgaḍam the hill of Perumāl?'
10:45|=|How can we speak? Our king is lord of those\nIn ancient heaven: him all heaven's lords adore:\nHe in two strides the whole globe measuréd\nSo that no stick-point's space escaped: 'twas he\nWho came to birth among the cowherd folk!
10:46|=|Howe'er one pleads that she is but a girl,\nThe black sea pities not but roars on still!\nO thou cloud-coloured, serpent-couched, is't meet\nFor thee to slight her here, who by thy grace\nAlone can henceforth keep her chastity?
10:47|Kannan|Kaṇṇan
10:48|"give|give
10:50|his grace.|his grace?
10:51|=|Like days, months, years, and ages—crowding nights\nHave come, to make me pale for tuḷasī\n—Sweet garland on the head of heaven's lord\nWith the curved discus! Now to destroy me quite\nComes this one night, a thousand ages long!
10:52|=|I spake not of him as the lord of time,\nWorld-swallowing. Seeing a kaḷām fruit I said\n'Its colour 's like the sea!' 'Ah, shameless one!'\nMy mother cried: 'Like the world-swallower\nYou mean!'—Oh, clear my name to her, my friends!
10:53|tulasi|tuḷasī
10:54|=|A soft south breeze is blowing, that has played\nOn tuḷasī upon his head who knows\nAll things, his great eyes closed in sleep, reclined\nOn breaking waves; the lord who gulped the world:\nWho did a mount uproot and hold for shade!
10:56|tulasi Heart!|tuḷasī! Heart!
10:57|=|While her fair moon-child wails, sad Evening stands\nBeside the blood-red battle field where fell\nHer lord red-sceptred: helped by tuḷasī\n(My heavenly lord's, who fought in Southern Laṅkā!)\nShe tortures me, to snatch away my bloom!
10:58|=|Not mine to sound the mighty power which slew\nTormenting Naraka, and Vāṇan's arms\nDestroyed! My foolish heart, on tuḷasī bent,\n(Worn by my lord who shines like a black hill)\nHas gone and left me nothing but this pain!
10:61|"fell|fell
10:62|=|The deep-toned anṛil cherishes its mate\nEver before her eyes, in a thorny nest\nOn the courtyard palm. Ah! as she sobs and lisps\nThe cloud-hued's names, I know not if she'll live\nOr if her frame and spirit mild must pass!
10:64|ape!'—|ape!—
10:65|=|He rescued Hara when he begged with bowl\nUnsavoury—skull of Brahmā lotus-sprung!\nHe wields the disc and conch: 'twas he who wept\nWhen his nurse beat him—butter-thief!—one day!\nHow then shall I of him make my complaint?
10:66|=|The parted anṛil's mournful note, the roar\nO' the foaming sea, flooding the flowery marsh—\n—This thing and that, grieving this girl divine\nWho sings the virtues of thy mighty bird—\nIs this thy work, for all the world to blame?
10:67|Meru's|Mēru's
10:68|two strides|two strides!
10:70|=|None my heart longs for save the thief who touch'd\nAnd ate the butter in the closepacked hoops—\nHim of the belly huge who at a gulp\nSwallow'd the world: the trickster who as Dwarf,\nGain'd the three steps great Bali granted him.
10:72|Thou made|Thou'st made
10:73|whoVe|who've
10:73|at Mai|at Māl
10:74|=|From sleepless seers and others who adore\nHe takes away the pain of endless births:\nThe mystery of the mighty form of him,\nUnique and self-dependent—'butter-thief'!—\nHard e'en for gods to grasp that slighting word!
10:76|=|Who scan these hundred flowers, the wreath of words,\nThe prayer of Māṛan of famed Kurukūr\nWhose wreath's the feet of saints who name Māl's names—\n—They in deceptive matter shall not sink\nThick with the mire of deeds that lead to birth!
`;
/** Stanza numbers the OCR lost, read on the page images: [key, number as printed]. */
const ALVARS_NUMBERS: [string, string][] = [];
/** Stanzas whose double quotation marks the print itself leaves unbalanced (keys as in alvars-text.tsv). */
const ALVARS_ODD: string[] = [];

async function alvars() {
  const pages = djvuLines(await iaXml(ALVARS_BASE.id, ALVARS_BASE.xml));
  // the pages the base OCR skipped: Windows' OCR of the same page image (points → the djvu's 300-dpi pixels); its
  // stanza numbers come back as lines of their own, and are put back at the head of their lines
  const k = 1300 / 312;
  for (const [p, ls0] of winOcrPages(rawPath("scans", ALVARS_BASE.pdf), ALVARS_WINOCR)) {
    if (pages[p].length) throw new Error(`alvars: pdf ${p} has base OCR`);
    const nums = ls0.filter((l) => /^[\dIlO]{1,3}\.$/.test(l.t) && l.x0 < 40);
    const ls = ls0.filter((l) => !nums.includes(l)).map((l) => {
      const n = nums.find((x) => Math.abs(x.y0 - l.y0) < 4);
      return n ? { ...l, t: `${n.t.replace(/[Il]/g, "1").replace(/O/g, "0")} ${l.t}`, x0: n.x0 } : l;
    });
    pages[p] = ls.map((l) => ({ page: p, x: Math.round(l.x0 * k), top: Math.round(l.y0 * k), h: Math.round((l.y1 - l.y0) * k), t: l.t, boxes: [[l.x0 * k, l.y0 * k, l.x1 * k, l.y1 * k]] }));
  }
  const first = pages.findIndex((ls) => ls.some((l) => /^1\. Reverence, reverence/.test(l.t)));
  const last = pages.findIndex((ls, i) => i > first && ls.some((l) => /^APPENDIX/.test(l.t)));
  if (first < 0 || last < first) throw new Error(`alvars: bounds ${first} ${last}`);
  const step = stepOf(pages.slice(first, last), 30, 50);
  const START = /^[^\w‘'"]{0,2}(\d{1,3}) ?[.,]+ ?(.*)$/;
  const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
  const lines: VLine[] = [];
  const printed = new Map<string, string>(); // a stanza's number as printed
  let hymn = 1;
  let seq = 0; // the stanza open in this hymn (0: none yet)
  let num = 0; // the last printed number in this hymn
  // head: after the hymn's number; intro: Hooper's introduction; ready: the stanzas may begin; in: in a stanza;
  // situation: Tiruviruttam, Hooper's line on who speaks; off: after a stanza, in his comment
  let mode: "head" | "intro" | "ready" | "in" | "situation" | "off" = "intro";
  let prev: DLine | undefined;
  let sitLeft = 0;
  const open = (l: DLine, t: string, n?: string) => {
    seq++;
    if (n) printed.set(`${hymn}:${seq}`, n);
    lines.push({ ...l, t, key: `${hymn}:${seq}` });
    prev = l;
  };
  for (let p = first - 1; p < last; p++) {
    let ls = pages[p].slice().sort((a, b) => a.top - b.top).filter((l) => /[A-Za-z]{2}/.test(l.t) || /^[IVXLl|\]]{1,4}$/i.test(l.t.trim()) || START.test(l.t.trim()));
    if (!ls.length) {
      console.log(`alvars: pdf ${p} has no text (a plate)`);
      continue;
    }
    if (/HYMNS O|TRANSLATIONS|NOTES \d|^\d+ /.test(ls[0].t) && ls[0].t.length < 50) ls = ls.slice(1);
    const small = smallType(ls, step);
    const full = ls.filter((l) => rightOf(l) - l.x > 700);
    const xs = (full.length ? full : ls).map((l) => l.x).sort((a, b) => a - b);
    const left = xs[Math.floor(xs.length * 0.15)];
    const right = full.length ? median(full.map(rightOf)) : 1180;
    // the footnotes: from the first line, after a space, that starts with a note mark
    const NOTE = /^[|_\-—~.,]*\s*(?:[*+?!†‡§®©°^•¢$£]|\d{1,2}\s)/;
    const foot = ls.findIndex((l, i) => i > 0 && l.top - ls[i - 1].top > step * 1.2 && NOTE.test(l.t.trim()) && !START.test(l.t.trim()));
    if (foot > 0) ls = ls.slice(0, foot);
    prev = undefined;
    for (const l of ls) {
      const t = l.t.trim();
      // a hymn's number, set alone (the base OCR reads II as Il, V as Vv, X as x)
      const rn = t.toUpperCase().replace(/[L|\]1]/g, "I").replace(/^VV$/, "V");
      if (p >= first && ROMAN.indexOf(rn) === hymn && Math.abs((l.x + rightOf(l)) / 2 - (left + right) / 2) < 120) {
        hymn++;
        seq = num = 0;
        mode = "head";
        prev = undefined;
        continue;
      }
      if (process.env.SHOW && p >= +process.env.SHOW && p <= +process.env.SHOW + 1) console.log(`pdf ${p} ${l.top} ${small.has(l) ? "S" : "-"} ${mode} x${l.x - left} ${t.slice(0, 50)}`);
      if (small.has(l)) {
        if (mode === "head") mode = "intro";
        if (mode === "in" && hymn === 10) mode = "off";
        continue;
      }
      if (mode === "ready" && /^INTRODUCTION/.test(t)) mode = "intro";
      if (mode === "head" || mode === "intro") {
        if (/^INTRODUCTION/.test(t)) mode = "intro";
        else if (/TRANSLATION/.test(t)) mode = "ready";
        // the poet and poem, in capitals: the stanzas follow (unless an introduction does)
        else if (mode === "head" && /^[A-Z]{4,}[A-Z ,.]*[:;]/.test(t)) mode = "ready";
        if (mode !== "ready" && !(START.test(t) && +START.exec(t)![1] === 1)) continue;
        if (mode === "ready" && !START.test(t) && /TRANSLATION|^[A-Z]{4,}[A-Z ,.]*[:;]/.test(t)) continue;
      }
      const m = START.exec(t);
      const numbered = !!m && +m[1] > num && +m[1] <= num + 12 && l.x - left < 80;
      if (numbered) {
        num = +m[1];
        // Tiruviruttam: the number heads Hooper's line on who speaks; the stanza is the indented lines after it
        if (hymn === 10) {
          seq++;
          printed.set(`${hymn}:${seq}`, m![1]);
          mode = "situation";
          sitLeft = l.x - 45;
        } else {
          open(l, t, m![1]);
          mode = "in";
        }
        continue;
      }
      // (Tiruviruttam: the stanza's lines are set in from Hooper's lines above and below it)
      const indented = hymn === 10 ? l.x - sitLeft > 65 : l.x - left > 65;
      if (hymn === 10) {
        if (mode === "situation") {
          if (!indented) {
            sitLeft = Math.min(sitLeft, l.x);
            continue;
          }
          mode = "in";
          lines.push({ ...l, key: `${hymn}:${seq}` });
          prev = l;
          continue;
        }
        if (mode === "in" && !indented) mode = "off"; // Hooper's comment
        if (mode !== "in") continue;
      } else if (mode === "ready") {
        if (!ALVARS_VERSE.has(hymn)) continue; // (the prose hymn's stanzas are all numbered)
        open(l, t); // an unnumbered first stanza
        mode = "in";
        continue;
      } else if (mode !== "in") continue;
      // a verse line's turnover (set far in, the line above running to the margin) joins its line
      const turn = !!prev && prev.page === l.page && rightOf(prev) > right - 40 && l.x - prev.x > 30 && rightOf(l) - l.x < 400;
      // a verse hymn's next stanza, unnumbered: a wider space on the same page
      if (ALVARS_VERSE.has(hymn) && hymn !== 10 && !turn && prev && prev.page === l.page && l.top - prev.top > step * 1.55) {
        open(l, t);
        continue;
      }
      const sep = ALVARS_VERSE.has(hymn) && !turn ? "\n" : " ";
      lines.push({ ...l, key: `${hymn}:${seq}`, sep });
      prev = l;
    }
  }
  if (hymn !== 10) throw new Error(`alvars: ${hymn} hymns`);
  const settled = await settleLines("alvars", lines, ALVARS_WITS);
  const { verses, pages: pageOf } = gather(settled, tidyProse);
  // the printed number off the stanza's first line
  for (const [key, t] of verses) if (printed.has(key) && hymn) verses.set(key, t.replace(/^[^\w‘'"]{0,2}\d{1,3} ?[.,]+ ?/, ""));
  for (const [key, n] of ALVARS_NUMBERS) printed.set(key, n);
  await dump("alvars", verses, pageOf);
  writeFileSync(rawPath("alvars-numbers.tsv"), [...verses.keys()].map((k) => `${k}\t${printed.get(k) ?? "-"}`).join("\n") + "\n");
  if (unread(ALVARS_READ)) return console.log("alvars: not read yet, dump only");
  // "ref|n=|7": the stanza's number as printed (one the OCR lost or misread; "-" for none)
  const rows = ALVARS_READ.split("\n");
  for (const r of rows.filter((x) => /^[^|]+\|n=\|/.test(x))) {
    const [ref, , n] = r.split("|");
    if (n === "-") printed.delete(ref);
    else printed.set(ref, n);
  }
  applyRead("alvars", rows.filter((x) => !/^[^|]+\|n=\|/.test(x)).join("\n"), verses);
  const chapters: Chapter[] = ALVARS_HYMNS.map((title, i) => {
    const vs: Verse[] = [];
    for (const [key, t] of verses) {
      if (!key.startsWith(`${i + 1}:`)) continue;
      const n = printed.get(key);
      vs.push(n ? { v: String(vs.length + 1), t, n } : { v: String(vs.length + 1), t });
    }
    // (a hymn whose stanzas are all printed and numbered 1, 2, 3 ... needs no second number)
    if (vs.every((v) => v.n === v.v)) for (const v of vs) delete v.n;
    return { title, verses: vs };
  });
  await resetVersion("alvar-hymns", "hooper");
  await writeBook("alvar-hymns", "hooper", "alvar-hymns", chapters, 10, new Set(ALVARS_ODD));
}

// ───────────────────────────── Plotinus, the First Ennead (MacKenna) ─────────────────────────────

const PLOTINUS_BASE = { id: "plotinusethicalt0001step", xml: "plotinusethicalt0001step_djvu.xml" };
/** Other scans of the 1917 printing. (The Boston issue of 1918 and the later collected scans are not used.) */
const PLOTINUS_WITS = [
  { id: "plotinusethicalt01plotuoft", file: "plotinusethicalt01plotuoft_djvu.txt" },
  { id: "ethicaltreatises0001plot", file: "ethicaltreatises0001plot_djvu.txt" },
  { id: "plotinustranslat01burkuoft", file: "plotinustranslat01burkuoft_djvu.txt" },
];
const ORD = ["FIRST", "SECOND", "THIRD", "FOURTH", "FIFTH", "SIXTH", "SEVENTH", "EIGHTH", "NINTH"];
/**
 * The tractates: MacKenna's titles, and the number of sections he prints in each (the standard division, except that his
 * Eighth Tractate has 12 sections where later editions have 15).
 */
const PLOTINUS_TRACTATES: [string, number][] = [
  ["I. 1. The Animate and the Man", 13],
  ["I. 2. On Virtue", 7],
  ["I. 3. Dialectic", 6],
  ["I. 4. On True Happiness", 16],
  ["I. 5. Happiness and Extension of Time", 10],
  ["I. 6. Beauty", 9],
  ["I. 7. On the Primal Good and Secondary Forms of Good", 3],
  ["I. 8. On the Nature and Source of Evil", 12],
  ["I. 9. \"The Reasoned Dismissal\"", 1],
];
/**
 * Section numbers the base OCR lost (each is set alone above its section; read on the page images): [tractate,
 * section, the section's first words as the base OCR has them, or the OCR's junk reading of the number itself ("skip")].
 */
const PLOTINUS_SECTIONS: [number, number, RegExp, "skip"?][] = [
  [1, 4, /^Let us consider, then, the hypothesis of a coalesc/], // pdf 43
  [3, 5, /^But whence does this science derive its own initia/], // pdf 65
  [4, 3, /^Now if we draw no distinction as to kinds of life/], // pdf 70
  [5, 8, /^It may be urged that the actual presence of past/], // pdf 87
  [6, 2, /^Let us, then, go back to the source/], // pdf 90
  [6, 3, /^Fried : \|$/, "skip"], // pdf 91
  [7, 3, /^But if life is a good, is there good for all/], // pdf 102
];
const PLOTINUS_READ = String.raw`
# Every section read in full on the page images of plotinusethicalt0001step by four readers (tractates 1-2, 3-4, 5-7,
# 8-9). Kept as printed: "a principle or order and beauty" (2:2), "Soul grasps come after a mode" (2:3), "What is now
# sees" (2:4), "Wisdom and, so the perfecting" (3:6), "it could not be deserved to be called" (4:16), "irremoveably"
# (7:1). Broken type read as intended: "evii" (1:9), "belorg" (1:5), "t'e" (1:10), the "a" of "be a weakness" (4:8),
# "make" (3:4), and "immortal," (1:2, p. 41) and "fulness of life," (4:3, p. 70), where the scan cannot tell a comma whose
# tail failed to print from a stop: read as the commas the sense needs. Section numbers the vote put back from the witnesses ("3-", "4-") and running heads are taken out; the
# print's spaced points of omission (". . .") are kept spaced.
# ── tractates 1-2 (pdf 40-61) ──
1:2| state. 3-| state.
1:3|Sense- Perception|Sense-Perception
1:3|through this inferior. 4-|through this inferior.
1:4|the Soul weaves equally absurd|the Soul weaves"; equally absurd
1:4|call the Animate. 5-|call the Animate.
1:5|common to the Couplement; ment; they|common to the Couplement; they
1:6|the recipient, the Animate. Bete¦ THE ANIMATE AND THE MAN 35|the recipient, the Animate.
1:6|the Soul- Faculty? 7-|the Soul-Faculty?
1:7|But the "We How have|But the "We"? How have
1:7|only the "Ours but at|only the "Ours"; but at
1:8|towards what it fashions. 9-|towards what it fashions.
1:9|Reasoning- Faculty|Reasoning-Faculty
1:9|elusive "Couplement.|elusive "Couplement."
1:10|to the interior MAN|to the interior man.
2:1|i\n\nSince Evil is here|Since Evil is here
2:1|But what is this escape? "\n\nIn attaining Likeness to God, "we read. And this is explained as" becoming just and holy, living by wisdom, "the entire|But what is this escape?\n\n"In attaining Likeness to God," we read. And this is explained as "becoming just and holy, living by wisdom," the entire
2:2|men of the Civic Virtues attain Likeness. 3-|men of the Civic Virtues attain Likeness.
2:3|this world's ways and things in dealing|this world's ways and things": in dealing
2:3|or to the Transcendence. 4-|or to the Transcendence.
2:4|is dead to us. 5-|is dead to us.
2:6|its less noble companion. 7-|its less noble companion.
2:7|comes into action? The solution|comes into action?\n\nThe solution
2:7|Supreme Exemplar. THIRD TRACTATE|Supreme Exemplar.
# ── tractates 5-7 (pdf 83-103) ──
5:1|=|Is it possible to think that Happiness increases with Time, Happiness which is always taken as a present thing?\n\nThe memory of former felicity may surely be ruled out of count, for Happiness is not a thing of words, but a definite condition which must be actually present like the very fact and act of life.
5:2|be actually present. 3-|be actually present.
5:3|all he has had. 4-|all he has had.
5:6|once for all attained. 7-|once for all attained.
5:7|timeless Being. We must not|timeless Being.\n\nWe must not
5:7|together, where- 76 PLOTINUS wheresoever|together, wheresoever
5:8|last year's morality. 9-|last year's morality.
6:1|forms and Seivis the ear|forms and draws the ear
6:1|delicious in itself. Again since|delicious in itself.\n\nAgain since
6:1|Intellectual- Principle|Intellectual-Principle
6:2|hierarchy of when it sees|hierarchy of Being—when it sees
6:2|respects to Ideal- Form|respects to Ideal-Form
6:2|from the Divine. 3-|from the Divine.
6:3|in doubt whenever\n\nany lovely thing presents itself for judgement. Or\n\nperhaps the soul itself acts immediately, affirming the Beautiful\n\n'mime atin? where|in doubt whenever any lovely thing presents itself for judgement.\n\nOr perhaps the soul itself acts immediately, affirming the Beautiful where
6:3|music are I arbitrary|music are not arbitrary
6:3|where they are seen. 4-|where they are seen.
6:4|known as Lovers. 5-|known as Lovers.
6:5|declare themselves. What do|declare themselves.\n\nWhat do
6:5|is not Real- Being|is not Real-Being
6:6|Intellectual- Principle|Intellectual-Principle
6:6|grasps and moulds. 7-|grasps and moulds.
6:7|the Self- Intent|the Self-Intent
6:7|part in this\n\nGe noblest|part in this noblest
6:8|blind even in the World,|blind even in the Lower-World,
6:8|there as here. "\n\nLet us flee then to the beloved Fatherland this is|there as here.\n\n"Let us flee then to the beloved Fatherland": this is
6:8|few turn to use. 9-|few turn to use.
7:1|its Intellection, tion, but|its Intellection, but
7:2|Intellectual- Principle|Intellectual-Principle
7:2|with the Good. 3-|with the Good.
# ── tractates 8-9 (pdf 103-120) ──
8:1|i.\n\nThose enquiring|Those enquiring
8:1|Ideal- Form|Ideal-Form
8:2|Intellective-Act. Act.|Intellective-Act.
8:2|Intellectual- Kosmos|Intellectual-Kosmos
8:2|upon the Third. 3-|upon the Third.
8:3|Evil- Absolute|Evil-Absolute
8:3|Abso- Absolute Formlessness|Absolute Formlessness
8:4|4- The bodily Kind|The bodily Kind
8:4|Intellectual- Principle|Intellectual-Principle
8:5|the case with Matter. Matter has not|the case with Matter.\n\nMatter has not
8:6|and this Place\n\nNot quite so|and this Place"?\n\nNot quite so
8:6|the other 99—sickness|the other—sickness
8:6|Essence- Authentic|Essence-Authentic
8:6|clash in effect. 7-|clash in effect.
8:7|the words "mortal nature\n\nThe answer|the words "mortal nature"?\n\nThe answer
8:8|Reason- Principles|Reason-Principles
8:8|participation in it. 9-|participation in it.
8:9|Reason- Principle|Reason-Principle
8:9|Ideal- Form|Ideal-Form
8:10|contrary to Form. "\n\nBut, "it may be said," the Kind|contrary to Form.\n\n"But," it may be said, "the Kind
8:10|Self-Existent Evil. "\n\nThis objection|Self-Existent Evil."\n\nThis objection
8:10|occasion of evil but not Absolute.|occasion of evil but not Evil-Absolute.
8:11|weakness: ness:|weakness:
8:12|that are good. There must then be|that are good.\n\nThere must then be
8:12|for their Remembrance. "|for their Remembrance.
# the print's spaced points of omission (the readers saw them spaced on pdf 57, 102, 111, 119)
2:4|And this is...?|And this is . . .?
4:7|or... Zeus... by|or . . . Zeus . . . by
7:3|life... why|life . . . why
8:7|immortals... but|immortals . . . but
9:1|You will not dismiss your Soul lest it go forth... "(taking|"You will not dismiss your Soul lest it go forth . . ." (taking
# ── tractates 3-4 (pdf 61-83) ──
3:1|On Dialectic (THE Upward Way) i.\n\nWhat art|What art
3:2|upward way. 3-|upward way.
3:3|in the science. 4-|in the science.
3:4|the "Meadows of Truth it employs|the "Meadows of Truth": it employs
3:4|the Authentic- Existence and of the Kinds|the Authentic-Existence and of the First-Kinds
3:4|to account. 5-|to account.
3:5|Contemplative-Wisdom." ' And|Contemplative-Wisdom." And
3:5|with Authentic- Existence|with Authentic-Existence
4:2|living being:—"\n\nWhen|living being:—\n\n"When
4:2|domain? "\n\nIf|domain?"\n\nIf
4:2|accessible. What then is happiness? Let us try basing it upon Life. 3-|accessible.\n\nWhat then is happiness? Let us try basing it upon Life.
4:3|most complete. 4-|most complete.
4:4|takes no part. 5-|takes no part.
4:5|Priam." "The Sage,"|Priam."\n\n"The Sage,"
4:5|bravely...\n\nuntil|bravely . . . until
4:5|essential to happiness.|essential to happiness."
4:6|still, intact. 7-|still, intact.
4:8|grieve over mis- 66 PLOTINUS misfortune|grieve over misfortune
4:8|unshakeable soul. 9-|unshakeable soul.
4:9|felicity. "\n\nWell, a Sage let him remain, "they say," still,|felicity.\n\n"Well, a Sage let him remain," they say, "still,
4:9|be happy? "\n\nBut|be happy?"\n\nBut
4:9|The Authentic- Existent|The Authentic-Existent
4:10|Rational and Intellectual- Principles|Rational and Intellectual-Principles
4:10|and the Intellectual- Principle act|and the Intellectual-Principle act
4:11|still content. If it be admitted|still content.\n\nIf it be admitted
4:15|fluteplayer|flute-player
4:15|half-thing. As for|half-thing.\n\nAs for
4:16|many a Time|many a time.
`;
const PLOTINUS_ODD: string[] = [];

async function plotinus() {
  const pages = djvuLines(await iaXml(PLOTINUS_BASE.id, PLOTINUS_BASE.xml));
  const first = pages.findIndex((ls) => ls.some((l) => /^FIRST TRACTATE/.test(l.t)));
  if (first < 0) throw new Error("plotinus: no first tractate");
  const step = stepOf(pages.slice(first, first + 30), 60, 95);
  const lines: VLine[] = [];
  let tr = 0;
  let sec = 0;
  let title = false; // the tractate's title lines, after its heading
  let done = false;
  for (let p = first; p < pages.length && !done; p++) {
    // (signature letters and specks out: a line needs a word of three letters, or is a lone section number)
    let ls = pages[p].slice().sort((a, b) => a.top - b.top).filter((l) => /[A-Za-z]{3}/.test(l.t) || (l.t.trim().length <= 5 && l.h > 28));
    // the running head (title and page number) and a lone page number at the foot
    if (ls.length && (/\d/.test(ls[0].t) || /PLOTINUS/.test(ls[0].t)) && ls[0].t.length < 60 && (ls[1] ? ls[1].top - ls[0].top > step * 1.2 : true)) ls = ls.slice(1);
    if (ls.length && /^\d+$/.test(ls.at(-1)!.t.trim())) ls = ls.slice(0, -1);
    if (!ls.some((l) => /[a-z]{3} [a-z]{2,} [a-z]{2,}/.test(l.t))) {
      if (tr) done = true;
      continue;
    }
    const small = smallType(ls, step);
    const body = ls.filter((l) => rightOf(l) - l.x > 1200);
    const left = median(body.map((l) => l.x));
    for (const [k, l] of ls.entries()) {
      const t = l.t.trim();
      const head = new RegExp(`^${ORD[tr] ?? "NONE"} TRACTATE`).exec(t);
      if (head) {
        tr++;
        sec = 1;
        title = true;
        continue;
      }
      if (!tr) continue;
      if (title) {
        // the title in capitals (and a second line of it)
        if (t.replace(/[^A-Za-z]/g, "").length && t.replace(/[^A-Z]/g, "").length / t.replace(/[^A-Za-z]/g, "").length > 0.7) continue;
        title = false;
      }
      if (small.has(l) && process.env.SHOW) console.log(`plotinus: small type (kept; a quotation?): pdf ${p} ${t.slice(0, 70)}`);
      const gapBefore = k > 0 ? l.top - ls[k - 1].top : step * 2;
      // a section number, set alone at the left (the OCR often misreads it: "Pe", "ee")
      const lone = rightOf(l) - l.x < 160 && t.length <= 5 && l.x - left < 80 && gapBefore > step * 1.3;
      const lost = PLOTINUS_SECTIONS.find(([a, b, re]) => a === tr && b === sec + 1 && re.test(t));
      if (lone || lost) {
        sec++;
        if (process.env.SHOW) console.log(`section ${tr}:${sec} pdf ${p} "${t}"`);
        if (lone || lost?.[3]) continue;
      }
      const para = l.x - left > 70;
      if (process.env.SHOW && gapBefore > step * 1.8 && k > 0) console.log(`wide space before ${tr}:${sec} pdf ${p} gap ${(gapBefore / step).toFixed(1)} "${t.slice(0, 50)}"`);
      lines.push({ ...l, key: `${tr}:${sec}`, sep: para ? "\n\n" : " " });
    }
  }
  const got = new Map<number, number>();
  for (const l of lines) got.set(+l.key.split(":")[0], Math.max(got.get(+l.key.split(":")[0]) ?? 0, +l.key.split(":")[1]));
  const off = PLOTINUS_TRACTATES.map(([, n], i) => (got.get(i + 1) === n ? "" : `I.${i + 1}: ${got.get(i + 1)} sections, expected ${n}`)).filter(Boolean);
  if (off.length) console.log(`plotinus: SECTION COUNTS OFF:\n${off.join("\n")}`);
  const settled = await settleLines("plotinus", lines, PLOTINUS_WITS);
  const { verses, pages: pageOf } = gather(settled, (t) => t.split("\n\n").map(tidyProse).join("\n\n"));
  await dump("plotinus", verses, pageOf);
  if (off.length) throw new Error("plotinus: section counts off");
  if (unread(PLOTINUS_READ)) return console.log("plotinus: not read yet, dump only");
  applyRead("plotinus", PLOTINUS_READ, verses);
  const chapters: Chapter[] = PLOTINUS_TRACTATES.map(([title], i) => ({
    title,
    verses: [...verses].filter(([k]) => k.startsWith(`${i + 1}:`)).map(([k, t]) => ({ v: k.split(":")[1], t })),
  }));
  await resetVersion("plotinus-enneads", "mackenna");
  await writeBook("plotinus-enneads", "mackenna", "first-ennead", chapters, 9, new Set(PLOTINUS_ODD));
}

// ───────────────────────────── The Religious System of the Amazulu, Part I (Callaway) ─────────────────────────────

const CALLAWAY_BASE = { id: "relamazulu00calluoft", xml: "relamazulu00calluoft_djvu.xml" };
/** Other scans of the same sheets (the 1868 part issue and the 1870 collected issue): their English column, from the djvu.xml. */
const CALLAWAY_WITS = [
  { id: "ReligiousSystemOfTheAmazulu", xml: "TheReligiousSystemOfTheAmazulu_djvu.xml" },
  { id: "religioussystem00callgoog", xml: "religioussystem00callgoog_djvu.xml" },
  { id: "religioussystem04callgoog", xml: "religioussystem04callgoog_djvu.xml" },
];
/**
 * The accounts, in order: by the narrator who signs each (as printed, in small capitals), or, for the few Callaway
 * prints without a signature, as his own remark before them names the speaker. Repeated names are separate accounts.
 */
const CALLAWAY_ACCOUNTS: string[] = [
  "Uguaise Mdunga (an Ilala)",
  "A refugee from Zululand (his name not known)",
  "Ufulatela Sitole",
  "Umpengula Mbanda",
  "A young Ibakca, answering Callaway's question about Uthlanga",
  "Umpengula Mbanda",
  "Umpengula Mbanda",
  "Ungqeto Wakwatshange",
  "Umfezi",
  "Unolala Zondi",
  "Ushunguiwane Zimase",
  "Ushunguiwane Zimase",
  "An old man, a stranger (his name not given)",
  "Unsukuzonke Memela",
  "Ugxumela",
  "Ukoto Mhlongo",
  "Uludonga (an Ingwane)",
  "The mother of Ubapa, as told by Umpengula Mbanda",
  "Ubebe",
  "Ubebe, as told by Umpengula Mbanda",
  "Unjan, as told by Umpengula Mbanda",
  "Unjan",
  "Ulangeni (an old Ikxosa), as told by Umpengula Mbanda",
  "Umpengula Mbanda",
  "Umpengula Mbanda",
  "Umpengula Mbanda",
];
/** The paragraph (key as in callaway-text.tsv, or a row's insertion) each account begins with, read on the page images. */
const CALLAWAY_STARTS: string[] = ["1:1", "2:1", "2:6+1", "3:1", "4:2", "4:2+1", "5:1", "6:1", "7:2", "7:4+1", "8:1", "8:5+1", "9:1", "9:7+1", "10:1", "10:10+1", "11:1", "12:1", "12:5+1", "13:1", "13:1+1", "13:3", "13:3+1", "15:1", "16:1", "17:1"];
const CALLAWAY_READ = String.raw`
# Every paragraph of the English column read in full on the page images of relamazulu00calluoft by three readers
# (pdf 8-38, 38-67, 67-89). Footnote matter the layout pass let through (two-column examples inside notes, the
# izibongo in note 4, note 27) is deleted; paragraphs the column split are joined, and English lines it lost put back.
# Callaway's q (Umvelinqangi) and x (Utikxo, Ikxosa) are kept; the small capitals opening an account are set in
# ordinary case. Kept as printed: "Such then is the real facts" (5:1), "Unzwadi" beside "Ungwadi" (11:1), "the children
# of that man has children" (10:13), "staid" (10:2), "whitemen", "so-and so and so-and-so" (15:6), "that great itongo"
# (17:5). The print's "?" is often a broken "7" or "1" shape: read as "?".
# ── pp. 1-31 (pdf 8-38), REFs 1:1-5:17: one reader ──
1:1|UNKULUNKULU is no longer|Unkulunkulu is no longer
1:3|It is said lie sent|It is said he sent
1:3|went slowly s it loitered|went slowly; it loitered
1:4|At length Unkuluukulu sent|At length Unkulunkulu sent
1:5|men will die/'|men will die."
1:6|Amatongo 'P he gave|Amatongo; he gave
1:8|great man; who dreams|great man; he who dreams
1:8|will get well" The bullock|will get well." The bullock
1:8|Then we will kill many|Then we will kill many cattle, and laud the Itongo, and see that the Itongo of our house is good."
2:1|=|The old men say that Unkulunkulu is Umvelinqangi, for they say he came out first; they say he is the Uthlanga from which all men broke off. The old men say that Unkulunkulu is; he made the first men, the ancients of long ago; the ancients of long ago died; there remained those who had been begotten by them, sons, by whom we hear that there were ancients of long ago who knew the breaking off of the world. They did not know Unkulunkulu; they did not see him with their eyes; they heard it said that Unkulunkulu was. He came out where men broke off from Uthlanga. He begat the ancients of long ago; they died and left their children; they begat others, their sons, they died; they begat others; thus we at length have heard about Unkulunkulu. It was our ancestors who told us the accounts of Unkulunkulu and of the ancients of long ago.
2:2|pray to Unkulunkulu|pray to Unkulunkulu?
2:3|=|There are none. They pray to the Amatongo; they honour them that they may come and save them.
2:3+1|+|Who are the Amatongo?
2:6|=|All the bones of the bullock are collected, and the owner of the cattle burns them, that wizards may not take them, and apply medicines to them and injure the man who was sick, and he become ill again.
2:6+1|+|It was said at first before the arrival of missionaries, if we asked, "By what were the stones made?"—"They were made by Umvelinqangi." It is said that we men came out of a bed of reeds, where we had our origin. When we asked, "By what was the sun made?" they said, "By Umvelinqangi." For we used to ask when we were little, thinking that the old men knew all things which are on the earth; yet forsooth they do not know; but we do not contradict them, for neither do we know.
2:8|made by Umvelinyangi but|made by Umvelinqangi; but
2:13|cattle and com,|cattle and corn,
3:1|IN the speech|In the speech
3:9|when we were bom; it is not a word; it is very old; we do not|when we were born; it is not a new word; it is very old; we do not know its age.
4:1|-|
4:2|=|"O, he exists no longer. As my grandfather no longer exists, he too no longer exists; he died. When he died, there arose others, who were called by other names. Uthlanga begat Unsondo; Unsondo begat the ancestors; the ancestors begat the great grandfathers; the great grandfathers begat the grandfathers; and the grandfathers begat our fathers; and our fathers begat us."
4:2+1|+|But for my part I say they speak truly who say that Unkulunkulu is named Umvelinqangi. But as for what they say respecting his having a wife, I have not heard of it. What I have heard is this, that men sprang from Unkulunkulu, as if he made them because he existed (before them); it was not said that Unkulunkulu had a wife. This is what we know.
4:3|worshipped; 35 and|worshipped; and
4:7|=|But he is not like that Unkulunkulu who, we say, made all things. But the former we call a king, for we say, he is above. Unkulunkulu is beneath; the things which are beneath were made by him. We said nothing about that king which is above but that which we say to a man who is afraid, "What have you injured which belongs to the king?" We know that he who has sinned against him is struck by him; but we know nothing that can save us from being smitten. Neither do we see in what respect we have sinned either in his sight or in that of Unkulunkulu. We say, "We are righteous, for all that we do we were permitted to do by Unkulunkulu."
4:8|-|
4:10|we said, he came to be,|we said, he came to be, and died; that is all we said.
5:1|and died; that is all we said. When|When
5:3|made for us. "|made for us.
5:4|the evil of it?|the evil of it?"
5:9|it now appeal's to be so|it now appears to be so
5:10|done for us 1"|done for us?"
5:15|helped by the Tdhlozi|helped by the Idhlozi
5:16|I have no IdhlozL I now|I have no Idhlozi. I now
# ── pp. 31-60 (pdf 38-67), REFs 6:1-12:17: one reader ──
6:5|=|Utshange is the praise-giving name of our house; he was the first man of our family,—our Unkulunkulu, who founded our house. We pray to him, saying, "Matshange! Ye people of the house of Utshange!" We pray to him for anything we wish to have; we and all of the family of Utshange pray to him. If we wish to have cattle, we say, "Ye people of our house." [And if you pray thus] you will get cattle. We say, "Ye people of our house, people of the house of Utshange, people of the house of Udumakade!"
7:1|-|
7:4|=|We say, "O Lord, what have we destroyed? What sin have we done? We have done no sin."
7:4+1|+|I, Unolala, [say] that when I was still a very little child, I heard numerous old tales of our people. Unokqopoza said:
7:5|=|There were at first two women in a bed of reeds; one gave birth to a white man, and one to a black man. It is said that these two women were the Unkulunkulu of the primitive men. And as regards that bed of reeds, we enquired of him, but he did not say, it is in such a place; but he said, "I too heard it of the old men; no man knows the situation of that bed of reeds." Further, we children who are the offspring of men of old were not like those of the present time, who worry themselves with finding out knowledge: for our parts we used not to question a great man; when he told us a tale we used just to listen because we were fools; we now see that which we ought to have enquired about, but about which we did not enquire because of our folly.
7:5+1|+|And those women gave birth to children, there being no food which was eaten. They saw corn, and maize, and pumpkins; they were all ripe. One of the women took a pumpkin and boiled it, and gave her child a mouthful, not regarding it as food, but poison, and thinking perhaps he would die at once, and no longer worry her without ceasing by his crying, when he was crying for food. But the pumpkin fattened the child; and the other woman looked and said, "O, forsooth, we thought it was nothing but poison, and in fact it was food." Thus then it became known that corn and maize and pumpkins are food. They ate them and became fat. They harvested them and hoarded them and were helped.
8:1|nation are you 1"|nation are you?"
8:1|Who is your king]"|Who is your king?"
8:5|=|I say, then, that Uzimase is the Unkulunkulu of our tribe. I do not know another Unkulunkulu of all men. But the Unkulunkulu of our tribe was derived from Uthlanga, from whence all people were derived. Some say in answer to our enquiries, Uthlanga was of many colours; they say, "He was white on one side, on the other black; and on another side he was covered with bush." So we say, "Perhaps they spoke of the hairiness of his body, and so called it bush." And people say that he too gave them existence by begetting them.
8:5+1|+|Some say, one Unkulunkulu came from beneath; and another descended from above in a fog. They did not understand him who came down in a fog. They say he was altogether white. They say, "There descended Ungalokwelitshe." They say, those who were beneath started on seeing him. He said, "Why do you start at me, since I too am a man, and resemble you?" They say, cattle were taken at the place where he descended, and they slaughtered them for him; but they say he did not eat them; he ate that which he brought with him. He stayed there a long time. Another fog came, and he disappeared, and they saw him no more.
9:2|=|Unkulunkulu told men saying, "I too sprang from a bed of reeds."
9:3|=|Unkulunkulu sprang from a bed of reeds, and a woman (a wife) sprang from the bed of reeds after him. They had one name, viz., Unkulunkulu.
9:3+1|+|We heard it said Unkulunkulu sprang from a bed of reeds. There first appeared a man, who was followed by a woman. Both are named Unkulunkulu. The man said, "You see us because we sprang from the bed of reeds," speaking to the people who came into being after him. It is said all men sprang from Unkulunkulu, the one who sprang up first.
9:5|Umvelinangi is the same|Umvelinqangi is the same
9:7|=|He looked on the sun when it was finished, and said, "There is a torch which will give you light, that you may see." He looked on the cattle and said, "These are cattle. Be ye broken off, and see the cattle; and let them be your food; eat their flesh and their milk." He looked on wild animals and said, "That is such an animal. That is an elephant. That is a buffalo." He looked on the fire and said, "Kindle it, and cook, and warm yourself; and eat meat when it has been dressed by the fire." He looked on all things and said, "So-and-so is the name of every thing."
9:7+1|+|There sprang up a man and a woman. The name of both was Unkulunkulu. They sprang from a reed, the reed which is in the water. The reed was made by Umvelinqangi. Umvelinqangi caused grass and trees to grow; he created all wild animals, and cattle, and game, and snakes, and birds, and water, and mountains.
9:8|=|He made a reed; the reed gave origin to Unkulunkulu and his wife. Unkulunkulu begat primitive men. Unkulunkulu said, "I, Unkulunkulu, and my wife are the offspring of Umvelinqangi; he begat us with a reed, it being in the water. At his origin he said, "We will fight and stab each other with spears, that the strongest may be manifest who overcomes the other; and he who overcomes the other shall be the great king; and he who is overcome shall be the dependent. And all people shall wait upon him who is the king who overcomes the other."
9:9|-|
9:10|Umvelinangi was|Umvelinqangi was
10:3|elephants; j all|elephants; all
10:4|Behold com.|Behold corn.
10:5|eaten V"|eaten?"
10:10|=|As regards the bed of reeds, on the day they came into being, it swelled, and when it had burst they came out. After that there broke off the uthlanga of cattle and of all other animals.
10:10+1|+|I say for my part that the Unkulunkulu whom we know is he who was the father of Utshaka; Usenzangakona was Utshaka's father. After Usenzangakona comes Utshaka. Utshaka had no children. After him Udingane was made king. After that they killed Udingane, and made Umpande king to this day, those two kings, Utshaka and Udingane, having no children.
10:11|=|Ujama was the father of Usenzangakona, the father of the Utshakas; it is he who is Unkulunkulu. There are Omvelinqangi. We used to hear of Undaba, the son of Ukubayeni. They were the ancestors of Ujama.
10:13|=|We do not speak of power when we say Unkulunkulu, but especially of age. For the word great does not say he was old by twice, but he is old by once; and if the children of that man has children, they will speak by the reduplicated name, and unite their father's name with his, and say Unkulunkulu, that is, one who is very old.
10:14|=|It was said that two people came out of a reed. There came out a man and a woman. At their word there came out all those works which we see, both those of cattle and of food,—all the food which we eat.
10:15|-|
10:16|=|When we were children it was said, "The Lord is in heaven." We used constantly to hear this when we were children; they used to point to the Lord on high; we did not hear his name; we heard only that the Lord is on high. We heard it said that the creator of the world is the Lord which is above. When I was growing up it used to be said, the creator of the world is above; people used always to point towards heaven.
11:1|=|Ungwadi, Ujani, Umasumpa, Umatiwana, Uzikali, our father. Ungwadi is Unkulunkulu. Ujani was the father of Umasumpa. Umasumpa was the father of Umatiwana. Umatiwana was the father of Uzikali. Uzikali had many children. He had Ungazana and Umfundisi. We do not know others. Unzwadi was the father of Uswanalibomvu. Uswanalibomvu was the father of Ungabazi.
11:2|gave us shields also to|gave us shields also to carry.
12:1|=|The mother of Ubapa says:—At first, that is, when Utshaka was a man and was entering into the kingdom; we girls were beginning to marry at that time; I used continually to hear it said that the corn which we eat sprang from a bed of reeds; there was a bed of reeds; when it was ripe it was red. And people saw constantly a beautiful thing in the bed of reeds. At length they said, "Just let us taste what kind of a thing this is." They plucked it, and ate it, and said, "O, forsooth, it is good, it is food." So it was taken home and cultivated.
12:2|continually, ally,|continually,
12:5|=|But as for Unkulunkulu, Ubapa's mother did not mention him of her own accord. But I tried to direct her attention to him, that she might speak of him of her own accord. But I could not get her to mention him of her own accord. At length I mentioned the name of Unkulunkulu; and she understood and said, "Ah! it is he in fact who is the creator which is in heaven, of whom the ancients spoke." But Ubapa said, "No! she now begins to speak at cross purposes. She did not say this to the Missionary yesterday. She said Unkulunkulu was from beneath. But now she says he was from above." And she said, "Yes, yes! he went up to heaven afterwards." She left the first account, and began to say, "Truly Unkulunkulu is he who is in heaven. And the whitemen, they are the lords who made all things."
12:5+1|+|The chief enquires then what our forefathers believed.
12:6|=|The primitive faith of our fathers was this, they said, "There is Unkulunkulu, who is a man, who is of the earth." And they used to say, "There is a lord in heaven." When it hailed, and thundered, they said, "The lord is arming; he will cause it to hail. Put things in order." They said this to our mothers, and they set all things in order, cattle and corn.
12:7|-|
12:8|-|
12:9|-|
12:10|the lord plays 1|the lord plays?
12:13|of whom you speak 1"|of whom you speak?"
12:16|black oxen;;u there|black oxen; there
12:16|rain came from lord|rain came from the lord
12:17|Is it yours is it not the lord's 1|Is it yours? is it not the lord's?
# ── pp. 60-82 (pdf 67-89), REFs 13:1-17:5: one reader (13:1 takes in the English at the foot of pdf 67 the parse missed) ──
13:1|=|I have done as you directed, Teacher, and asked of Ubebe what men meant by the word Umdabuko, when they say, "The Umdabuko of men." He replied, "When we say Umdabuko we speak of that from which men sprang; and because they sprang from that, we say, 'The Umdabuko of men.' Further, as regards that lord who is above, I never heard our fathers say he had a mother or wife. I never heard such a thing. It is Unkulunkulu only of whom it was said he gave men origin by means of Uthlanga, and so we said, the Umdabuko is Uthlanga."
13:1+1|+|When I asked him, saying, "Unjan, what do you say about that Unkulunkulu, of whom we black men used to talk?" he replied, "Him who, we said, made all things?" I replied, "Yes. I enquire that I might know what has always been the truth about him." He said, "Yes, yes! Do you not understand that we said Unkulunkulu made all things that we see or touch?" I said, "Yes! Just go on. I am listening for the conclusion." And he said, "Although it was said he made all things, yet for my part I see that it was said, he was an old man of ours, a man like us; for we did not point to any place where he was, but said he was a man who came into being first of all other men, who was older than all of us, Umvelinqangi. So then I see that by our word we said Unkulunkulu made all things, but we know not whence he sprang." I asked, "Where is he now?" He said, "O, he is dead." I asked, "Where is he gone?" He replied, "We too used to ask, and it was answered, 'he is dead.' But by that it is evident that all things were not made by a man, who is now dead; they were made by one who now is."
13:3|=|The ancients said that it was Unkulunkulu who gave origin to men, and every thing besides, both cattle and wild animals. They said it was an ancient man who gave origin to these things, of whom it is now said that ancient man is lord; it is said, he is the Lord which is above. We have now heard from you that the Lord which is in heaven is he who made every thing. The old men said that Unkulunkulu was an ancestor and nothing more, an ancient man who begat men, and gave origin to all things.
13:3+1|+|Ulangeni, an old Ikxosa, but one living at a mission-station, paid us a visit. I went to him and enquired of him what he knew about Unkulunkulu, because I saw he was a very old man. When I entered the house where Ulangeni was, I enquired of him, saying, "My father, help me in the matter of Utikxo, and tell me where Utikxo is said to be? And whether the word came into use after the arrival of the missionaries?"
13:4|the word Utik.ro is|the word Utikxo is
13:5|=|Then I asked, "Since you merely used the word Utikxo, what did you mean? Since what is very truth about him you knew not, what did you mean?" He replied, "As regards the use of Utikxo, we used to say it when it thundered, and we thus knew that there is a power which is in heaven; and at length we adopted the custom of saying, Utikxo is he who is above all. But it was not said that he was in a certain place in heaven; it was said he filled the whole heaven. No distinction of place was made."
13:6|Utik&o is not|Utikxo is not
13:7|=|This, then, is what I heard of Ulangeni. So I enquired further, "Have you never heard of Unkulunkulu?" He replied, "I have for the most part heard Unkulunkulu mentioned when stones are thrown on an isivivane; when a man throws a stone, he says, 'Generations of Unkulunkulu,' and passes on." So I said, "What Unkulunkulu does he mean?" Ulangeni said in reply, "He means the first man before all other men, who was created by Utikxo first. And men saw him. Utikxo was concealed by Unkulunkulu, and was seen by no one; men saw Unkulunkulu, and said he was the creator of all things, Umvelinqangi; they said thus because they did not see Him who made Unkulunkulu. And so they said Unkulunkulu was God. This is what I know about Unkulunkulu."
13:8|-|
14:1|-|
14:3|=|He said, "On the arrival of the English in this land of ours, the first who came was a missionary named Uyegana. On his arrival he taught the people, but they did not understand what he said; he used to sleep in the open air, and not in a house; but when he saw a village he went to it, and although he did not understand the people's language, he jabbered constantly to the people, and they could not understand what he said. At length he went up the country, and met with two men—a Dutchman and a Hottentot; he returned with them, and they interpreted for him. We began to understand his words. He made enquiries amongst us, asking, 'What do you say about the creation of all things?' We replied, 'We call him who made all things Utikxo.' And he enquired, 'Where is he?' We replied, 'In heaven.' Uyegana said, 'Very well. I bring that very one to you of this country.' And there were two men, both men of consequence; one was named Unsikana, and the other Unxele. Both became believers. Unxele continued to live at his own village. Unsikana united with Uyegana, the missionary. These men began to dispute about the name Utikxo. Unxele said, 'Utikxo is beneath.' Unsikana denied, saying, 'No! Unxele. Utikxo is above. I see that he is above from whence power proceeds.' The two disputed on that subject, until at length Unxele was overcome, for he said, 'He is beneath,' meaning Unkulunkulu when he said 'He is beneath.' But Unsikana said, 'No! Utikxo is in the high place.' At length the word Utikxo was universally accepted on the arrival of the missionaries. For we used to speak of the whole heaven, saying, 'Utikxo dwells in the whole heaven;' but did not clearly understand what we meant. But the faith of Unsikana is wonderful. We do not understand what it was like, for when he had refuted Unxele, he composed a great hymn for him, which he called 'The Hymn of God;' and to this day that hymn is a great treasure among the Amakxosa. It celebrates the great power of God. And the man Unsikana did a wonderful thing at his death. He went with his son into the forest. When he entered the forest he sought for a large tree called the Umumbu; he found one and cut it down; he measured it by his own size; he carved it and made a box of it, and a cover for it, hollowing it so as to be equal to himself inside. When it was finished he carried it home; he assembled his children and said to them, 'My children, you see I have cut this tree, that when I am dead you may place me in it, and not look on my nakedness.' And in fact he died a few days after."
15:1|relative of mine? P Do|relative of mine? Do
15:1|painful to me T"|painful to me?"
15:1|"Umvelinangi, who|"Umvelinqangi, who
15:3|call Unkuluiikulu.|call Unkulunkulu.
15:3|kill us'?"|kill us?"
15:4|=|But it is not said he is nothing. He is really a man; but children are made sport of through him, when they are told to go and call him. For it is well known that he died. But it is this which makes it clear that he is the means of making a sport of children, for even the place where he died is not known even to the old men. But when children are sent, they are told to go yonder; or they say that he is here near at hand, or that he is at this very place. And children call and call again and again; but he cannot answer. They return to report that he does not answer. The people say, "Shout aloud; call him with a loud voice." When the children hear it said that they are to shout aloud, they shout aloud until they are hoarse, and their voice is scarcely audible; and they begin to see that they are deceived, and ask, "How is it that Unkulunkulu does not hear shrill words with which we first shouted? Now, how can he any longer hear, since we are now hoarse?" But because they have been told to shout, even though they are hoarse they cannot leave off shouting. The end of their shouting is this:—One of the bigger boys goes to call them, saying, "Come back now." He says this because the people have now finished what they wished to do without the children. So the children return, and say, "He did not answer." The people reply, "O, he is a great way off. It is now no longer of consequence."
15:6|been deceived 1 We|been deceived? We
15:6|so-andso,|so-and-so,
16:1|THE account|The account
16:2|=|It is said the black men came out first from the place whence all nations proceeded; but they did not come out with many things; but only with a few cattle and a little corn, and assagais, and picks for digging with the arms, and some other things which they have; fire to kindle, that they might not eat raw food, but that which is cooked; and potters' earth is a thing which they know, to wit, if we temper earth, and make it a vessel, and leave it that it may dry; and when it is dry, burn it with fire, that it may be red; we know that although water be now poured into it, it will no longer fall to pieces, for it has now become strong; and wisdom which suffices to help ourselves when we are hungry, and to understand the time of digging, that it may not pass and we die of famine, through not knowing suitable and unsuitable times. Our little knowledge just sufficed for helping ourselves; we had no great knowledge.
16:3|-|
17:1|THE white men|The white men
17:5|Unkulimkulu,or Uthlaiiga.|Unkulunkulu, or Uthlanga.
`;
/** Accounts (by their first paragraph) with period wording now offensive (a white man's "like a dog", "Hottentot", the
 * white men "perfect" beside black men's "folly of utter ignorance"): each gets the note below. */
const CALLAWAY_NOTED = ["2:6+1", "13:3+1", "16:1", "17:1"];
const CALLAWAY_NOTE = "This account, recorded in the 1860s, uses terms and comparisons now considered offensive. It is reproduced unaltered as a record of the text and its translation; this site does not endorse them.";
/** Paragraphs whose double quotation marks the print itself leaves unbalanced (keys as in callaway-text.tsv). */
const CALLAWAY_ODD: string[] = ["9:8", "12:12", "12:15", "15:6"];

type Col = { eng: DLine; account: boolean }[];
/** The narrators' names as the base OCR reads them, signed at the foot of the isiZulu column after each account. */
const SIGNED = /^(?:VGTAISE|UFULATELA|UMPE[NX]GULA|UNGQETO|UNOLALA|USHUNGUIWANE|UNSUKUZONKE|UKOTO M|ULUDONGA|UBEBE)/;
/**
 * The English column of Part I (pages first..last-1) in reading order, each line marked where a new account begins: with
 * the first isiZulu line after a narrator's signature (the English column runs level with the isiZulu). No line of
 * these OCRs runs across both columns; the footnotes and Callaway's remarks, set across the page, are left out.
 */
function englishColumn(pages: DLine[][], first: number, last: number, sign?: RegExp) {
  const out: Col = [];
  let pending = true; // the first line begins account 1
  for (let p = first; p < last; p++) {
    let ls = pages[p].slice().sort((a, b) => a.top - b.top).filter((l) => /[A-Za-z]/.test(l.t));
    if (ls.length && /^\W*\d*\W*U.{4,14}[.,]?\W*\d*$/.test(ls[0].t.trim().replace(/ /g, ""))) ls = ls.slice(1); // the running head
    if (!ls.length) continue;
    const L = Math.min(...ls.map((l) => l.x));
    const R = Math.max(...ls.map(rightOf));
    const mid = (L + R) / 2;
    const kind = (l: DLine) => (l.x > mid - 60 ? "eng" : rightOf(l) < mid + 60 ? "zulu" : "wide");
    let boundary = Infinity; // a new account begins with the first English line from here down
    for (const [k, l] of ls.entries()) {
      const kd = kind(l);
      if (sign && kd !== "eng" && sign.test(l.t.trim()) && !/,/.test(l.t)) {
        // the next account's first isiZulu line, if it begins on this page (before the footnotes)
        const next = ls.slice(k + 1).find((x) => kind(x) !== "eng");
        if (next && kind(next) === "zulu") boundary = next.top - 40;
        else pending = true;
        if (process.env.SHOW) console.log(`callaway: signed pdf ${p} ${l.t} → ${next && kind(next) === "zulu" ? `top ${next.top}` : "next page"}`);
        continue;
      }
      if (kd !== "eng" || !/[a-z]{2}/.test(l.t)) continue;
      const account = pending || l.top >= boundary;
      if (account) {
        pending = false;
        boundary = Infinity;
      }
      out.push({ eng: l, account });
    }
  }
  return out;
}

async function callaway() {
  const pages = djvuLines(await iaXml(CALLAWAY_BASE.id, CALLAWAY_BASE.xml));
  const bounds = (ps: DLine[][]) => {
    let f = ps.findIndex((ls) => ls.some((l) => /^U\S{8,13} is no long/.test(l.t)));
    if (f < 0) f = ps.findIndex((ls) => ls.some((l) => /sent a chameleon/.test(l.t))) - 2; // (a witness's OCR may garble the first line)
    const e = ps.findIndex((ls, i) => i > f && ls.some((l) => /^APPENDIX\.?$|^ADDITIONAL NOTES/.test(l.t.trim())));
    if (f < 0 || e < 0) throw new Error(`callaway: bounds ${f} ${e}`);
    return [f, e];
  };
  const [first, last] = bounds(pages);
  const step = stepOf(pages.slice(first, last), 70, 100);
  // the witnesses: the English column of each other scan, cut out the same way
  const wits: { id: string; text: string }[] = [];
  for (const w of CALLAWAY_WITS) {
    const ps = djvuLines(await iaXml(w.id, w.xml));
    const [f, e] = bounds(ps);
    wits.push({ id: w.id, text: englishColumn(ps, f, e).map((x) => x.eng.t).join("\n") });
  }
  // the signed accounts end with Umpengula Mbanda's on p. 82 (pdf 89); what follows in Part I (pp. 83-99: Callaway's
  // questions and his informants' lists of the heads of generations, set among his own remarks) is left out
  const end = pages.findIndex((ls, i) => i > first && ls.some((l) => /^THE following account was obtained/.test(l.t)));
  if (end < 0 || end > last) throw new Error("callaway: no end");
  const col = englishColumn(pages, first, end, SIGNED);
  const lines: VLine[] = [];
  let acc = 0;
  let par = 0;
  for (const [k, { eng: l, account }] of col.entries()) {
    if (account) {
      acc++;
      par = 0;
    }
    // paragraphs: an indented first line (set in from the lines above and below it; the scans lean a little)
    const prev = k > 0 && col[k - 1].eng.page === l.page ? col[k - 1].eng : undefined;
    const next = k + 1 < col.length && col[k + 1].eng.page === l.page ? col[k + 1].eng : undefined;
    const near = [prev, next].filter((x): x is DLine => !!x && rightOf(x) - x.x > 400).map((x) => x.x);
    if (account || (near.length && l.x - Math.min(...near) > 45) || !par) par++;
    // note figures glued to a word or a stop ("known.1", "ly ;8", "lizard10")
    const t = l.t.trim().replace(/([A-Za-z.,;:!?'")\]])\d{1,3}(?=\s|$|[,;:.!?'")])/g, "$1");
    lines.push({ ...l, t, key: `${acc}:${par}` });
  }
  console.log(`callaway: ${acc} accounts`);
  const settled = await settleLines("callaway", lines, wits.map((w) => ({ id: w.id, file: "", text: w.text })), true);
  const { verses, pages: pageOf } = gather(settled, tidyProse);
  await dump("callaway", verses, pageOf);
  if (unread(CALLAWAY_READ)) return console.log("callaway: not read yet, dump only");
  applyRead("callaway", CALLAWAY_READ, verses);
  await resetVersion("amazulu-unkulunkulu", "callaway");
  // the accounts begin where the readers found each on the page images (CALLAWAY_STARTS); verses are numbered afresh
  if (CALLAWAY_STARTS.length !== CALLAWAY_ACCOUNTS.length || CALLAWAY_STARTS[0] !== [...verses.keys()][0]) throw new Error("callaway: account starts");
  const chapters: Chapter[] = [];
  const odd = new Set<string>();
  for (const [k, t] of verses) {
    const a = CALLAWAY_STARTS.indexOf(k);
    if (a >= 0) {
      if (a !== chapters.length) throw new Error(`callaway: account ${a + 1} starts out of order at ${k}`);
      chapters.push({ title: CALLAWAY_ACCOUNTS[a], verses: [], ...(CALLAWAY_NOTED.includes(k) ? { note: CALLAWAY_NOTE } : {}) });
    }
    const c = chapters.at(-1)!;
    c.verses.push({ v: String(c.verses.length + 1), t });
    if (CALLAWAY_ODD.includes(k)) odd.add(`${chapters.length}:${c.verses.length}`);
  }
  await writeBook("amazulu-unkulunkulu", "callaway", "unkulunkulu", chapters, CALLAWAY_ACCOUNTS.length, odd);
}

// ───────────────────────────── main ─────────────────────────────

const ALL: Record<string, () => Promise<void>> = { alvars, plotinus, callaway };

async function main() {
  const want = process.argv.slice(2);
  for (const w of want) if (!ALL[w]) throw new Error(`unknown job ${w}`);
  for (const [name, fn] of Object.entries(ALL)) if (!want.length || want.includes(name)) await fn();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
