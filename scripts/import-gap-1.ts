/**
 * Gap list, batch 1 (docs/missing-texts-gap-list.md): five public-domain texts from traditions that are thin on the site.
 *
 *   npx tsx scripts/import-gap-1.ts                 (all)
 *   npx tsx scripts/import-gap-1.ts kural kabir     (some)
 *
 *   kural     Tiruvalluvar, The Kural or the Maxims of Tiruvalluvar (V. V. S. Aiyar, Madras 1916): Wikisource's
 *             proofread transcription of the 1916 scan, settled word by word against the OCR of two more 1916 scans
 *             (archive.org in.ernet.dli.2015.102804 and .203867); doubts checked against the page images, plus a
 *             60-couplet sample read against them (KURAL_FIXES, KURAL_TITLES)
 *   kabir     Songs of Kabir (Rabindranath Tagore, New York 1915), Gutenberg #6519; words and punctuation compared with the
 *             OCR of the 1915 scan cu31924023165248, titles read on its page images (KABIR_SLIPS, KABIR_JOINS, KABIR_TITLES)
 *   shinran   Buddhist Psalms, from the Japanese of Shinran Shonin (S. Yamabe and L. Adams Beck, London 1921), Gutenberg
 *             #7015; compared with the OCR of the 1921 scan buddhistpsalms00shinuoft, and its ERRATA page applied (SHINRAN_SLIPS)
 *   kashf     al-Hujwiri, The Kashf al-Mahjub (R. A. Nicholson, Gibb Memorial XVII, 1911), Gutenberg #64786, with
 *             Nicholson's own list of corrections applied; compared with the OCR of a second 1911 scan
 *             (in.ernet.dli.2015.283428), which turned up no further slips
 *   aztec     Rig Veda Americanus: Sacred Songs of the Ancient Mexicans (D. G. Brinton, Philadelphia 1890),
 *             Gutenberg #14993 (the HTML edition, which keeps the Nahuatl ç; the plain text is a cross-check): Brinton's
 *             English and the Nahuatl he printed beside it (two versions), compared with two 1890 scans
 *
 * Raw downloads: data/raw/gap-1/. Footnotes, note marks, introductions, glosses and editors' notes are left out.
 * → data/texts/<work>/<version>/<book>/<n>.json
 */
import { cached, decodeEntities, gutenbergBody, resetVersion, roman, writeChapter, type Verse } from "./lib/world";

const RAW = "gap-1";
const GUT = (id: number) => `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`;
const pg = async (id: number) => gutenbergBody(await cached(RAW, `pg${id}.txt`, GUT(id)));

/** cached(), waiting and trying again when Wikimedia says "too many requests" (429). */
async function patient(dir: string, name: string, url: string) {
  for (let k = 0; ; k++) {
    try {
      return await cached(dir, name, url);
    } catch (e) {
      if (k >= 5 || !/: 429$/.test(String((e as Error).message))) throw e;
      await new Promise((r) => setTimeout(r, 20000 * (k + 1)));
    }
  }
}

const paras = (s: string) => s.split(/\n[ \t]*\n/).map((p) => p.replace(/^\n+|\s+$/g, "")).filter((p) => p.trim());
/** Lines of one paragraph → one line; italics underscores, double hyphens and note marks tidied. */
const tidy = (s: string) =>
  s
    .replace(/(\w)-\n\s*(?=[a-z])/g, "$1-")
    .replace(/\[\d+\]/g, "")
    .replace(/_/g, "")
    .replace(/--/g, "—")
    .replace(/\s*\n\s*/g, " ")
    .replace(/ {2,}/g, " ")
    .trim();

type Chapter = { title: string; verses: Verse[] };
const numbered = (texts: string[]): Verse[] => texts.filter(Boolean).map((t, i) => ({ v: String(i + 1), t }));

async function writeBook(work: string, version: string, book: string, chapters: Chapter[], expect?: number) {
  if (expect !== undefined && chapters.length !== expect) throw new Error(`${work}/${book}: ${chapters.length} chapters, expected ${expect}`);
  for (const [i, c] of chapters.entries()) {
    if (!c.verses.length) throw new Error(`${work}/${book} ${i + 1}: empty`);
    for (const v of c.verses) if (/\[\d+\]|_|\{\{|<ref|Footnote/.test(v.t)) throw new Error(`${work}/${book} ${i + 1}:${v.v}: markup left: ${v.t.slice(0, 120)}`);
    await writeChapter(work, version, book, i + 1, c.verses, undefined, c.title);
  }
  console.log(`${work.padEnd(22)} ${version.padEnd(14)} ${book.padEnd(20)} ${String(chapters.length).padStart(3)} chapters ${String(chapters.reduce((n, c) => n + c.verses.length, 0)).padStart(5)} verses`);
}

/** "IN PRAISE OF THE LORD" → "In Praise of the Lord". */
const SMALL = new Set(["a", "an", "and", "as", "at", "by", "for", "from", "in", "into", "of", "on", "or", "the", "to", "with", "is", "are", "be"]);
const titleCase = (s: string) =>
  s
    .toLowerCase()
    .replace(/[a-z\u00c0-\u024f\u1e00-\u1eff]+(?:'[a-z]+)?/g, (w, i: number) => (i > 0 && SMALL.has(w) ? w : w[0].toUpperCase() + w.slice(1)))
    .replace(/([-—:] ?)([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());

// ───────────────────────────── Kural ─────────────────────────────

const KURAL_INDEX = "The Kural or The Maxims Of Tiruvalluvar.pdf";
const KURAL_PAGES = 342;

/** The Page: wikitext of the Wikisource scan, 50 pages per API call, cached. */
async function kuralPages(): Promise<string[]> {
  const out: string[] = [];
  for (let a = 1; a <= KURAL_PAGES; a += 50) {
    const titles = Array.from({ length: Math.min(50, KURAL_PAGES - a + 1) }, (_, i) => `Page:${KURAL_INDEX}/${a + i}`);
    const url = `https://en.wikisource.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&format=json&formatversion=2&titles=${encodeURIComponent(titles.join("|"))}`;
    const j = JSON.parse(await patient(RAW, `kural-pages-${String(a).padStart(3, "0")}.json`, url)) as {
      query: { pages: { title: string; missing?: boolean; revisions?: { slots: { main: { content: string } } }[] }[] };
    };
    for (const p of j.query.pages) out[Number(p.title.split("/").pop())] = p.revisions?.[0].slots.main.content ?? "";
  }
  return out;
}

/** Errors in the Wikisource transcription, settled against the second scan's OCR and the page images (couplet: [bad, good]). */
const KURAL_FIXES: Record<number, [string, string][]> = {
  13: [["It rain", "If rain"]],
  125: [["all man", "all men"]],
  317: [["it thou injure", "if thou injure"]],
  334: [["Tine", "Time"]],
  458: [["the wise looks", "the wise look"]],
  466: [["not thou will be", "not thou wilt be"]],
  469: [["it thou suit", "if thou suit"]],
  539: [["to thy kind", "to thy mind"]],
  584: [["prince shalt", "prince shall"]],
  659: [["is wrong in", "is wrung in"]],
  675: [["in band", "in hand"]],
  705: [["of the eve among", "of the eye among"]],
  845: [["that be possesseth", "that he possesseth"]],
  1264: [["feelings but", "feelings: but"]],
  // a colon and semicolon pass against both scans, settled on the page images
  391: [["worth acquiring and after", "worth acquiring: and after"]],
  398: [["exalt him; even", "exalt him even"]],
  548: [["perish, even when", "perish even when"]],
  563: [["his people: he shall", "his people; he shall"]],
  618: [["faileth a man but", "faileth a man: but"]],
  697: [["pleasant to him; but", "pleasant to him: but"]],
  800: [["of the pure; as to", "of the pure: as to"]],
  1318: [["aiso", "also"]],
  // slips of the 1916 print itself (both scans have them)
  58: [["Gods", "Gods."]],
  59: [["denied him", "denied him."]],
  1052: [["humiliation", "humiliation."]],
  1070: [["At the the", "At the"]],
  1163: [["and and", "and"]],
};
/** Chapter names: the transcription's slips (115, 119) and the print's misprints (14, 18, 19). */
const KURAL_TITLES: Record<number, [string, string]> = {
  14: ["Purity of Conduct.", "Purity of Conduct"],
  18: ["Non-Conveting", "Non-Coveting"],
  19: ["Referaining", "Refraining"],
  115: ["The Public Humour", "The Public Rumour"],
  119: ["Bewail Ing", "Bewailing"],
};

async function kural() {
  const pages = await kuralPages();
  // body text only: no running heads, page numbers, rules or note references
  const body = pages
    .map((p) => (p ?? "").replace(/<noinclude>[\s\S]*?<\/noinclude>/g, "").replace(/\uFEFF/g, ""))
    .join("\n\n")
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, "")
    .replace(/<ref[^>]*\/>/g, "")
    .replace(/\{\{sup\|[^{}]*\}\}/gi, "")
    .replace(/\{\{(?:nop|rule|Custom rule[^{}]*|smallrefs?|dhr[^{}]*|pagebreak[^{}]*)\}\}/gi, "")
    .replace(/\{\{verse\|verse=(\d+)\}\}\s*/gi, "$1. ");
  // unwrap the remaining formatting templates ({{c|…}}, {{larger|…}}, {{larger block|…}}), innermost first
  let t = body;
  for (let k = 0; k < 6; k++)
    t = t
      .replace(/\{\{letter spacing\|[^|{}]*\|([^{}]*)\}\}/gi, "$1")
      .replace(/\{\{SIC\|[^|{}]*\|([^{}]*)\}\}/g, "$1") // the print's misprint, with Wikisource's correction: the correction
      .replace(/\{\{(?:c|center|[a-z-]*larger(?: block)?|smaller|sm|sc|bold|asc)\|([^{}]*)\}\}/gi, "$1");
  const span = t.slice(t.search(/CHAPTER 1\b/), t.search(/HERE ENDETH THE KURAL/));
  if (/\{\{|\}\}/.test(span)) throw new Error(`kural: template left: ${/[\s\S]{0,60}(\{\{|\}\})[\s\S]{0,60}/.exec(span)?.[0]}`);
  t = decodeEntities(t.replace(/'''|''/g, "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, ""));
  const start = t.search(/^\s*CHAPTER 1\s*$/m);
  const notes = t.search(/^\s*NOTES\s*$/m);
  if (start < 0) throw new Error("kural: no chapter 1");
  const main = t.slice(start, notes > start ? notes : undefined);
  const parts = main.split(/^\s*CHAPTER (\d+)\s*$/m);
  const chapters: Chapter[] = [];
  const speakers = new Set<string>();
  let n = 0;
  for (let k = 1; k < parts.length; k += 2) {
    const ch = Number(parts[k]);
    if (ch !== chapters.length + 1) throw new Error(`kural: chapter ${ch} after ${chapters.length}`);
    // Lines: a couplet's lines are joined; a run of capitals on lines of its own is a heading line.
    const lines = paras(parts[k + 1]).flatMap((p) => {
      const out: string[] = [];
      for (const l of p.split("\n").map((x) => x.trim()).filter(Boolean)) {
        if (/^(HERE (ALSO )?ENDETH|PART|SECTION|SUBDIVISION)\b/.test(l)) {
          out.push(`#${l}`);
          continue;
        }
        const caps = /^[A-Z][A-Z ,;:'.-]*$/.test(l) && !/^\d/.test(l);
        const prev = out[out.length - 1];
        if (prev !== undefined && !prev.startsWith("#") && !/^\d/.test(l) && (caps === /^[A-Z][A-Z ,;:'.-]*$/.test(prev))) out[out.length - 1] = `${prev} ${l}`;
        else out.push(l);
      }
      return out;
    });
    // The chapter's name is the first line; in Part III a speaker ("HE", "SHE", "THE MAID TO THE MISTRESS") is printed
    // above a couplet and is kept on a line of its own. Part and section headings fall at the end of the chapter before.
    const title = lines.shift()!;
    if (!title || !/^[A-Z][A-Z ,;:'.-]*$/.test(title)) throw new Error(`kural ${ch}: no title (${title})`);
    const verses: Verse[] = [];
    let speaker = "";
    for (const l of lines) {
      const m = /^(\d+)\s*\.\s*(\S.*)$/.exec(l);
      if (l.startsWith("#")) break; // the end of a section, or the next part's heading: nothing of this chapter follows
      if (m && Number(m[1]) < 1331) {
        if (Number(m[1]) !== n + 1) console.log(`kural: couplet ${n + 1} is numbered ${m[1]} in the transcription`);
        n++;
        verses.push({ v: String(n), t: speaker ? `${speaker}\n${m[2]}` : m[2] });
        if (speaker) speakers.add(speaker);
        speaker = "";
      } else if (/^[A-Z][A-Z ,;:'.-]*$/.test(l)) {
        speaker = l.replace(/\s+/g, " ").toLowerCase().replace(/^[a-z]/, (c) => c.toUpperCase());
      } else if (verses.length) verses[verses.length - 1].t += ` ${l}`; // a couplet broken by a page
      else throw new Error(`kural ${ch}: stray line ${l}`);
    }
    if (speaker && verses.length < 10) throw new Error(`kural ${ch}: speaker ${speaker} with no couplet`);
    for (const v of verses) {
      v.t = v.t.replace(/\s+([:;,.?!])/g, "$1").replace(/\s{2,}/g, " ").trim();
      for (const [bad, good] of KURAL_FIXES[Number(v.v)] ?? []) {
        if (!v.t.includes(bad)) throw new Error(`kural ${v.v}: fix not found: ${bad}`);
        v.t = v.t.replace(bad, good);
      }
    }
    if (verses.length !== 10) throw new Error(`kural ${ch}: ${verses.length} couplets`);
    let name = titleCase(title);
    if (KURAL_TITLES[ch]) {
      if (!name.includes(KURAL_TITLES[ch][0])) throw new Error(`kural ${ch}: title fix not found`);
      name = name.replace(...KURAL_TITLES[ch]);
    }
    chapters.push({ title: name, verses });
  }
  if (n !== 1330) throw new Error(`kural: ${n} couplets`);
  console.log(`kural speakers: ${[...speakers].join(" | ")}`);
  await resetVersion("kural", "aiyar");
  await writeBook("kural", "aiyar", "kural", chapters, 133);
}

// ───────────────────────────── Kabir ─────────────────────────────

/**
 * Slips of the e-text, checked against the 1915 scan (archive.org cu31924023165248; "He is Me" also in a 1916 printing),
 * keyed "poem:line" as the e-text's lines are numbered before the joins below.
 */
const KABIR_SLIPS: Record<string, [string, string]> = {
  "2:2": ["warrior. the", "warrior, the"],
  "7:2": ["are in the void—", "are in the void—."],
  "9:1": ["O How", "O how"],
  "12:6": ['scent "He is I"', 'scent "He is Me"'],
  "17:3": ["and Kabîr says", "and Kabîr says,"],
  "17:31": ["found in Vadas", "found in Vedas"],
  "17:64": ["this world..", "this world."],
  "20:7": ["go not elsewhere,", "go not elsewhere."],
  "21:7": ["beside you., and", "beside you, and"],
  "37:2": ["knowledge must die.", "knowledge must die:"],
  "37:4": ["join in the fight. Fight", "join in the fight! Fight"],
  "41:4": ["whatever I do., it", "whatever I do, it"],
  "46:5": ["O, Kazi", "O Kazi"],
  "68:1": ["contain myself:", "contain myself!"],
  "84:3": ["the Beggar He gives", "the Beggar? He gives"],
  "48:1": ["in Thatness I have seen beyond That-ness. In company", "in That-ness I have seen beyond That-ness, in company"],
  "61:9": ["which you. hold", "which you hold"],
  "70:1": ["contented., he", "contented, he"],
  "82:8": ["death., union", "death, union"],
  "98:5": ["Listen to me, brother' there", "Listen to me, brother! there"],
};
/** Lines the e-text runs together where the print starts a new line: [poem, the new line's opening]. */
const KABIR_SPLITS: [number, string][] = [[30, "None knows where it is:"], [38, "Thus, by opening the door,"]];
/** Lines the e-text breaks in two where the print has one: [poem, first line]. */
const KABIR_JOINS: [number, number][] = [[3, 8], [14, 1], [17, 18], [33, 4]];
/**
 * The Hindi titles as the 1915 print gives them (read on the page images), where the e-text's spelling differs. The
 * print's dots and lines under consonants are left out; its long vowels (ā ī ū ō) and ś are kept.
 */
const KABIR_TITLES: Record<number, string> = {
  1: "mo ko kahānd hūnro vande",
  3: "sādho bhāī, jīvat hī karo āśā",
  13: "anagadhiyā devā",
  19: "paramātam guru nikat virājain",
  20: "man tu pār utar kanh jaihau",
  21: "ghar ghar dīpak varai",
  22: "Sādho, so satgur mohin bhāwai",
  26: "ōnkār savai kōi sirjai",
  30: "yā tarivar men ek pakherū",
  31: "nis din sālai ghāw",
  32: "nacu re mero man matta hoy",
  38: "bhram ke tālā lagā mahal ye",
  59: "khasm na cīnhai bāwrī",
  61: "sukh sāgar men āyke",
  69: "jo khodāy masjid vastu hai",
  72: "tor hīrā hirāilwā kin cad men",
  73: "āyau din gaune kai ho",
  74: "are dil, prem nagar kā ant na pāyā",
  86: "jīw mahal men Śiw pahunwā",
  95: "sānī ke sangan sāsur āī",
  96: "samujh dekh man mīt piyarwā",
};
/** The e-text marks long vowels with a circumflex (â) and ś as s'; the print has macrons (ā) and ś. */
const macrons = (s: string) =>
  s.replace(/â/g, "ā").replace(/î/g, "ī").replace(/û/g, "ū").replace(/ô/g, "ō").replace(/ä/g, "ā").replace(/s['`]/g, "ś").replace(/S['`]/g, "Ś");
/** In the poems the print sets names plainly ("Kabir says", "Ramananda", "Brahman", "Gita"), except "Brahmās" (XV);
 * the e-text adds circumflexes. */
const plain = (s: string) => s.replace(/Brahmâs/g, "Brahmās").replace(/â/g, "a").replace(/î/g, "i").replace(/û/g, "u").replace(/ê/g, "e").replace(/ô/g, "o");

async function kabir() {
  const txt = await pg(6519);
  const body = txt.slice(txt.search(/^KABIR'S POEMS$/m));
  const parts = body.split(/^ {2}([IVXLC]+)\n/m);
  const chapters: Chapter[] = [];
  const used = new Set<string>();
  for (let k = 1; k < parts.length; k += 2) {
    const n = roman(parts[k]);
    if (n !== chapters.length + 1) throw new Error(`kabir: poem ${parts[k]} after ${chapters.length}`);
    const ls = parts[k + 1].split("\n");
    // the first line names the Hindi song in Kshiti Mohan Sen's edition: "I. 13. _mo ko kahân dhûnro bande_"
    const head = ls.findIndex((l) => l.trim());
    const ref = /^ {2}[IV]+\. *\d+\. +_(.+)_\s*$/.exec(ls[head]);
    if (!ref) throw new Error(`kabir ${parts[k]}: no reference line: ${ls[head]}`);
    const lines: string[] = [];
    for (const l of ls.slice(head + 1)) {
      if (!l.trim()) continue;
      if (/^ {4}\S/.test(l) && lines.length) lines[lines.length - 1] += ` ${l.trim()}`;
      else if (/^ {2}\S/.test(l)) lines.push(l.trim());
      else throw new Error(`kabir ${parts[k]}: odd line ${JSON.stringify(l)}`);
    }
    let texts = lines.map((l, i) => {
      let t = l.replace(/_/g, "").replace(/--/g, "—").replace(/ {2,}/g, " ");
      const fix = KABIR_SLIPS[`${n}:${i + 1}`];
      if (fix) {
        if (!t.includes(fix[0])) throw new Error(`kabir ${n}:${i + 1}: slip not found: ${fix[0]}`);
        t = t.replace(fix[0], fix[1]);
        used.add(`${n}:${i + 1}`);
      }
      return plain(t);
    });
    for (const [poem, line] of [...KABIR_JOINS].reverse()) if (poem === n) {
      texts = [...texts.slice(0, line - 1), `${texts[line - 1]} ${texts[line]}`, ...texts.slice(line + 1)];
      used.add(`join ${poem}:${line}`);
    }
    for (const [poem, at] of KABIR_SPLITS) if (poem === n) {
      const i = texts.findIndex((t) => t.includes(` ${at}`));
      if (i < 0) throw new Error(`kabir ${n}: split not found: ${at}`);
      const cut = texts[i].indexOf(` ${at}`);
      texts = [...texts.slice(0, i), texts[i].slice(0, cut), texts[i].slice(cut + 1), ...texts.slice(i + 1)];
      used.add(`split ${poem}`);
    }
    const title = KABIR_TITLES[n] ?? macrons(ref[1].replace(/_/g, ""));
    chapters.push({ title: title.replace(/^./, (c) => c.toUpperCase()), verses: numbered(texts) });
  }
  for (const key of Object.keys(KABIR_SLIPS)) if (!used.has(key)) throw new Error(`kabir: slip ${key} not applied`);
  if (KABIR_JOINS.some(([p, l]) => !used.has(`join ${p}:${l}`))) throw new Error("kabir: a join not applied");
  if (KABIR_SPLITS.some(([p]) => !used.has(`split ${p}`))) throw new Error("kabir: a split not applied");
  await resetVersion("songs-of-kabir", "tagore");
  await writeBook("songs-of-kabir", "tagore", "songs-of-kabir", chapters, 100);
}

// ───────────────────────────── Shinran ─────────────────────────────

/** Slips of the e-text, checked against the 1921 scan. */
const SHINRAN_SLIPS: [string, string][] = [
  ["the supreme that strengthened us", "the supreme that strengtheneth us"],
  // the book's own ERRATA page (p. [94]), which the e-text does not apply
  ["Let him that is set free, with single heart give praises unto One Buddha, for in so doing he praiseth all.", "Let him with single heart give praises unto One Buddha, for in so doing he praiseth all that is set free."], // 46
  ["Buddha of Loka-is-Vara-Raja", "Buddha of Lokeśvara-Raja"], // 54
  ["into the district of Dun.", "into the district of Fun."], // 142
  ["in the lands of Dun.", "in the lands of Fun, Funsei and Shinryo."], // 146
  ["there ninety sorts", "there ninety-five sorts"], // 245
  ["entereth the soul,", "entereth the ocean soul,"], // 256
  ["Fifty-six thousand and seventy years", "Fifty-six hundred and seventy million years"], // 259
  ["Mahamonugalyayana", "Mahamoudgalyayana"], // 339
  ["shall take part with our self-endeavour", "shall take the place of our self-endeavour"], // 349
];
/** ERRATA: "'325' must come before the word 'Throughout'" (p. 84), and the 325 printed after it is needless (p. 85). */
const SHINRAN_MOVE = { from: 324, at: "Throughout the many myriads of Kalpas" };

async function shinran() {
  const txt = await pg(7015);
  const a = txt.indexOf("BUDDHIST PSALMS\n\n\nLAUDING");
  const b = txt.search(/^\[Transcriber's Note/m);
  if (a < 0 || b < 0) throw new Error("shinran: bounds");
  const ps = paras(txt.slice(a, b)).map((p) => p.trim());
  // Psalms are numbered 1-350 through the book; the paragraphs and lines after a number belong to that psalm, and so do
  // Shinran's own notes at the end of a group ("These sixteen psalms written above are written by me, Gutoku…").
  const chapters: Chapter[] = [];
  const used = new Set<string>();
  let n = 0;
  for (const p of ps.slice(1)) {
    if (/^[A-Z][A-Z ,.ŌŪ-]+$/.test(p)) {
      chapters.push({ title: titleCase(p), verses: [] });
      continue;
    }
    const m = /^(\d+)\. ([\s\S]*)$/.exec(p);
    const c = chapters[chapters.length - 1];
    if (m) {
      if (Number(m[1]) !== n + 1) throw new Error(`shinran: psalm ${m[1]} after ${n}`);
      n++;
      c.verses.push({ v: m[1], t: tidy(m[2]) });
    } else c.verses[c.verses.length - 1].t += `\n${tidy(p)}`;
  }
  for (const c of chapters)
    for (const v of c.verses)
      for (const [bad, good] of SHINRAN_SLIPS) if (v.t.includes(bad)) (v.t = v.t.replace(bad, good)), used.add(bad);
  for (const [bad] of SHINRAN_SLIPS) if (!used.has(bad)) throw new Error(`shinran: slip not found: ${bad}`);
  const all = chapters.flatMap((c) => c.verses);
  const before = all.find((v) => v.v === String(SHINRAN_MOVE.from))!;
  const after = all.find((v) => v.v === String(SHINRAN_MOVE.from + 1))!;
  const cut = before.t.indexOf(SHINRAN_MOVE.at);
  if (cut < 0) throw new Error("shinran: psalm 325's opening not found");
  after.t = `${before.t.slice(cut)} ${after.t}`;
  before.t = before.t.slice(0, cut).trim();
  if (n !== 350) throw new Error(`shinran: ${n} psalms`);
  await resetVersion("shinran-psalms", "yamabe-beck");
  await writeBook("shinran-psalms", "yamabe-beck", "shinran-psalms", chapters, 20);
}

// ───────────────────────────── Kashf al-Mahjub ─────────────────────────────

/**
 * Nicholson's own "Corrections and Additions" (printed before his preface; the e-text keeps the errors and the list),
 * plus the e-text's slips. [bad, good, times]. His p. 51 note ("for Parg read Burk or Purg") gives no single reading and
 * is not applied. The six "(p. 3)" references in the Introduction (to be read "(p. 1)") point to the page where the
 * author's own words quoted stand; on this site those words are in the same chapter, so the references are left out.
 */
const KASHF_FIXES: [string, string, number][] = [
  ["just as the veil destroys revelation (mukáshafat)", "just as veiling destroys the unveiled object (mukáshaf)", 1],
  ["the infectious cankers of the age", "the cankers which infect age after age", 1],
  ["(ṣáḥib al-qulúb)", "(ṣáḥi´l-qulúb)", 1],
  ["AL-INṬÁKÍ", "AL-ANṬÁKÍ", 1],
  ["ABÚ MUḤAMMAD `ABDALLÁH B. KHUBAYQ", "ABÚ `ABDALLÁH B. KHUBAYQ", 1],
  ["ABÚ BAKR B. DULAF", "ABÚ BAKR DULAF", 1],
  ["ABU ´L-QÁSIM B. `ALÍ B. `ABDALLÁH", "ABU ´L-QÁSIM `ALÍ B. `ABDALLÁH", 1],
  ["Pádsháh-i", "Pádisháh-i", 1],
  ["(t`aṭíl)", "(ta`ṭíl)", 1],
  ["Ḥafṣ Miṣṣísí", "Ḥafṣ Maṣṣíṣí", 1],
  [" (p. 3)", "", 6],
  ["([s.]áḥib bulgha)", "(ṣáḥib bulgha)", 1], // the e-text's stand-in for a dotted s
  ["with khatin (sealing)", "with khatm (sealing)", 1], // so his index ("khatm, 5")
  ["´l-ṃuruwwa", "´l-muruwwa", 1], // a stray dot under the m
];

/** "ABU ´L-FAYḌ DHU ´L-NÚN B. IBRÁHÍM AL-MIṢRÍ" → "Abu ´l-Fayḍ Dhu ´l-Nún b. Ibráhím al-Miṣrí" */
const NAME_SMALL = new Set(["b.", "of", "the", "and", "as", "known", "generally", "called", "in", "to", "who", "his"]);
const nameCase = (s: string) =>
  s
    .toLowerCase()
    .split(" ")
    .map((w, i, all) => {
      if (i > 0 && !(i === 1 && /^\d+\.$/.test(all[0])) && NAME_SMALL.has(w)) return w;
      const m = /^(al-|´l-)?([`´]?)(.)(.*)$/u.exec(w);
      if (!m) return w;
      const [, pre, mark, first, rest] = m;
      return `${pre ? (i === 0 && pre === "al-" ? "Al-" : pre) : ""}${mark}${first.toUpperCase()}${rest}`.replace(/-al-(.)/u, (_, c: string) => `-al-${c.toUpperCase()}`);
    })
    .join(" ");

async function kashf() {
  const txt = (await pg(64786)).replace(/\r/g, "");
  // chapter names from the table of contents
  const contents = txt.slice(txt.search(/^ +CONTENTS\.$/m), txt.search(/^ +PREFACE\.$/m));
  const names: string[] = [];
  for (const m of contents.matchAll(/^ ([IVX]+)\. +(.+?)(?: {2,}[\dxiv-]+)?\n((?: {10}\S.*\n)*)/gm)) {
    const more = m[3].split("\n").map((l) => l.replace(/ {2,}[\dxiv-]+$/, "").trim()).filter(Boolean);
    names[roman(m[1])] = [m[2].replace(/\s+[\dxiv]+-[\dxiv]+$/, "").trim(), ...more]
      .join(" ")
      .replace(/_/g, "")
      .replace(/ {2,}/g, " ")
      .replace(/: ([a-z])/, (_, c: string) => `: ${c.toUpperCase()}`);
  }
  if (names.filter(Boolean).length !== 25) throw new Error(`kashf: ${names.filter(Boolean).length} chapter names`);

  let body = txt.slice(txt.indexOf("IN THE NAME OF GOD, THE MERCIFUL, THE COMPASSIONATE."), txt.search(/^ +INDEX\.$/m));
  const applied = new Map<string, number>();
  const fix = (s: string) => {
    for (const [bad, good] of KASHF_FIXES) {
      const k = s.split(bad).length - 1;
      if (k) (s = s.split(bad).join(good)), applied.set(bad, (applied.get(bad) ?? 0) + k);
    }
    return s;
  };
  // Nicholson's ` (ʿayn) and ´ (hamza, and the elided alif in "Abu ´l-"), set in ASCII by the e-text; raised case endings
  const glyphs = (s: string) => s.replace(/`/g, "ʿ").replace(/´/g, "ʾ").replace(/\^\{([a-z]+)\}/g, "$1").replace(/\^([a-z])/g, "$1");
  body = body.replace(/\s*\[\d+\]/g, (m) => (m.startsWith("\n") ? "\n" : ""));

  const parts = body.split(/^ +CHAPTER ([IVX]+)\.\n/m);
  const books: Chapter[][] = [[], []];
  for (let k = 0; k < parts.length; k += 2) {
    const ch = k === 0 ? 0 : roman(parts[k - 1]);
    if (k && ch !== books[1].length + 1) throw new Error(`kashf: chapter ${parts[k - 1]} after ${books[1].length}`);
    let ps = paras(parts[k]);
    // the chapter's printed name (capitals, sometimes with a parenthesis: "ON BLAME (_Malámat_).")
    if (k) while (ps.length && /^ {3,}[^a-z(]+(\(.*)?$/.test(ps[0].split("\n")[0]) && !/^ +\d+\./.test(ps[0])) ps.shift();
    else ps = ps.slice(1); // "IN THE NAME OF GOD…" stays as the first line of the opening prayer below
    if (!k) ps.unshift("IN THE NAME OF GOD, THE MERCIFUL, THE COMPASSIONATE.");
    const out: string[] = [];
    let held = "";
    let lastWasVerse = false;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      const first = p.split("\n")[0];
      if (/^Footnote \d+:$/.test(p.trim())) {
        // the note's own paragraph(s); a bracketed paragraph after a note is Nicholson's summary in the text ("[The author then relates…]")
        while (i + 1 < ps.length && /^ {2}[^\s[]/.test(ps[i + 1])) i++;
        continue;
      }
      if (/^ {3,}SECTION\.$/.test(p)) continue;
      const centred = /^ {3,}\S/.test(p);
      // a heading in capitals, sometimes with a parenthesis in small letters ("5. KHURÁSÁN (where now is…)"); the
      // numbered ones are sometimes set flush left ("1. THE CALIPH ABÚ BAKR, THE VERACIOUS (_al-Ṣiddíq_).")
      const capsPart = first.trim().split("(")[0];
      const capsHead = (centred || /^\d+\. ?[^a-z]/.test(first)) && p.split("\n").length <= 2 && /[A-Z]{2}/.test(capsPart) && !/[a-z]/.test(capsPart.replace(/_/g, ""));
      const italicHead = centred && /^ +_(Discourse|Chapter)\b|^ +_\S[^_]*_ and _[^_]+_, and the difference between them\.$/.test(p);
      if (capsHead || italicHead) {
        const lines = p.split("\n").map((l) => l.trim());
        const caseHead = (l: string) => {
          const m = /^([^(]*)(\(.*)?$/.exec(fix(l).replace(/\.$/, "").replace(/^(\d+)\.(?=\S)/, "$1. ").replace(/ B\.(?=\S)/g, " B. "))!;
          return `${nameCase(m[1].trim())}${m[2] ? ` ${m[2]}` : ""}`;
        };
        const head = capsHead ? [caseHead(lines[0]), ...lines.slice(1)].join(" ") : lines.join(" ");
        held += `${tidy(head).replace(/(?<!etc)\.$/, "")}\n`;
        lastWasVerse = false;
        continue;
      }
      if (centred || (/^ {4}\(\d\)/.test(p))) {
        // a verse quotation or a short list, set as lines under the paragraph it belongs to
        const t = p.split("\n").map((l) => tidy(l)).filter(Boolean).join("\n");
        if (held || !out.length) out.push(held + t), (held = "");
        else out[out.length - 1] += `\n${t}`;
        lastWasVerse = true;
        continue;
      }
      const t = tidy(p);
      if (lastWasVerse && !held && /^[a-z]/.test(t)) out[out.length - 1] += `\n${t}`; // the sentence runs on after the verse
      else out.push(held + t);
      held = "";
      lastWasVerse = false;
    }
    if (held) throw new Error(`kashf ${ch}: heading at the end: ${held}`);
    const verses = numbered(out.map((t) => glyphs(fix(t))));
    if (k === 0) books[0].push({ title: "The Author's Introduction", verses });
    else books[1].push({ title: glyphs(names[ch]), verses });
  }
  for (const [bad, , times] of KASHF_FIXES) if (applied.get(bad) !== times) throw new Error(`kashf: fix "${bad}" applied ${applied.get(bad) ?? 0} times, not ${times}`);
  await resetVersion("kashf-al-mahjub", "nicholson");
  await writeBook("kashf-al-mahjub", "nicholson", "kashf-introduction", books[0], 1);
  await writeBook("kashf-al-mahjub", "nicholson", "kashf-al-mahjub", books[1], 25);
}

// ───────────────────────────── Rig Veda Americanus ─────────────────────────────

/**
 * Brinton's twenty hymns. Each gives the Nahuatl (numbered stanzas), the variant readings of the Medicean MS, the
 * old Nahuatl gloss, his English (numbered as the Nahuatl) and his notes; only the Nahuatl and the English are kept.
 */
/** Brinton's English titles that the e-text misprints, checked on the 1890 page images. */
const AZTEC_TITLES: Record<number, [string, string]> = { 11: ["Olontecutli", "Otontecutli"] };
/** Slips of the e-text's English, checked against the 1890 scans (archive.org rigvedaamericanu00brin, _0). */
const AZTEC_SLIPS: [number, number, string, string][] = [
  [18, 2, "follow her", "follow her."], // the print's own: no full stop (both scans)
];
/** The Nahuatl: the e-texts' slips, checked against both 1890 scans and the page image (XIV, p. 52) and Brinton's glossary. */
const NAHUATL_SLIPS: [number, number, string, string][] = [
  [14, 2, "tlacolteutla", "tlaçolteutla"], // the HTML edition drops this one ç
  [18, 3, "chimalticpao", "chimalticpac"], // so the scan and the glossary ("Chimalticpac, XVIII, 3")
];

/** The HTML edition keeps the Nahuatl ç and the accents that the plain-text edition drops. */
async function aztecHtml() {
  const html = await cached(RAW, "pg14993-h.htm", "https://www.gutenberg.org/files/14993/14993-h/14993-h.htm");
  const clean = (s: string) => decodeEntities(s.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
  const ids = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii", "xiii", "xiv", "xv", "xvi", "xvii", "xviii", "xix", "xx"];
  return ids.map((id, i) => {
    const a = html.indexOf(`name="${id}-h"`);
    const b = i + 1 < ids.length ? html.indexOf(`name="${ids[i + 1]}-h"`) : html.indexOf(`name="glossary"`);
    if (a < 0 || b < 0) throw new Error(`aztec html: hymn ${id}`);
    const sec = html.slice(a, b);
    const nahTitle = clean(/<span lang="nah">([\s\S]*?)<\/span>/.exec(sec)![1]).replace(/\.$/, "");
    const nahOl = /<ol class="verses" lang="nah">([\s\S]*?)<\/ol>/.exec(sec)![1];
    const nah = [...nahOl.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => clean(m[1]));
    const t = sec.indexOf(`name="${id}-t"`);
    if (t < 0) throw new Error(`aztec html: no English in ${id}`);
    const enTitle = clean(/>([\s\S]*?)<\/a><\/h2>/.exec(sec.slice(t))![1]).replace(/^Translation\.\s*/, "").replace(/\.$/, "");
    const enOl = /<ol class="verses">([\s\S]*?)<\/ol>/.exec(sec.slice(t))![1];
    const en = [...enOl.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => clean(m[1]));
    return { nahTitle, nah, enTitle, en };
  });
}

async function aztec() {
  const html = await aztecHtml();
  const txt = (await pg(14993)).replace(/\r/g, "");
  // English names from the table of contents ("I. Hymn of Huitzilopochtli")
  const contents = txt.slice(txt.search(/^CONTENTS\.$/m), txt.search(/^LIST OF ILLUSTRATIONS\.$/m));
  const names = [...contents.matchAll(/^ *([IVX]+)\. (.+)$/gm)].map((m) => ({ n: roman(m[1]), name: m[2].trim() }));
  if (names.length !== 20 || names.some((x, i) => x.n !== i + 1)) throw new Error(`aztec: ${names.length} hymn names`);
  const body = txt.slice(txt.search(/^RIG VEDA AMERICANA$/m), txt.search(/^GLOSSARY\.$/m));
  const parts = body.split(/^([IVX]+)\. _(.+?)_\n/m);
  const en: Chapter[] = [];
  const nah: Chapter[] = [];
  const stanza = (p: string): Verse | undefined => {
    const m = /^ {2}(\d+)\. ([\s\S]+)$/.exec(p);
    return m ? { v: m[1], t: tidy(m[2]) } : undefined;
  };
  for (let k = 1; k < parts.length; k += 3) {
    const n = roman(parts[k]);
    if (n !== en.length + 1) throw new Error(`aztec: hymn ${parts[k]} after ${en.length}`);
    // state: nahuatl → (variants | gloss) → english (after its italic title) → notes
    let state: "nah" | "skip" | "gloss" | "en" = "nah";
    const a: Verse[] = [];
    const b: Verse[] = [];
    for (const p of paras(parts[k + 2])) {
      if (/^_Notes\._/.test(p)) break;
      const s = stanza(p);
      // hymn XVIII's variant readings lack their "_Var._" label: numbering that starts again ends the Nahuatl
      // (and XIX's set flush left)
      if (/^_Var\._/.test(p) || (state === "nah" && a.length && (/^\d+\. /.test(p) || (s && Number(s.v) <= Number(a[a.length - 1].v))))) state = "skip";
      else if (/^_Gloss\._/.test(p)) state = "gloss";
      else if (/^_Translation\._$/.test(p)) state = "skip";
      else if (/^_[\s\S]+_$/.test(p.trim()) && !s) state = "en"; // the English hymn's own title
      else if (s && state === "nah") a.push(s);
      else if (s && state === "en") b.push(s);
      else if (state === "nah" || state === "en") throw new Error(`aztec ${n}: stray paragraph ${p.slice(0, 80)}`);
    }
    if (!a.length || !b.length) throw new Error(`aztec ${n}: ${a.length} Nahuatl, ${b.length} English stanzas`);
    const nums = (vs: Verse[]) => vs.map((v) => v.v).join(",");
    if (nums(a) !== nums(b)) console.log(`aztec ${n}: Nahuatl stanzas ${nums(a)}, English ${nums(b)}`);
    for (const vs of [a, b]) vs.forEach((v, i) => { if (Number(v.v) !== i + 1) throw new Error(`aztec ${n}: stanza ${v.v} at ${i + 1}`); });
    // The text from the HTML edition; the plain-text edition's stanzas (above) must agree with it letter for letter once
    // its lost accents are set aside, so nothing is dropped or merged.
    const h = html[n - 1];
    const bare = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/—/g, "--").replace(/\s+/g, " ").trim();
    for (const [mine, theirs, what] of [[h.nah, a, "Nahuatl"], [h.en, b, "English"]] as const) {
      if (mine.length !== theirs.length) throw new Error(`aztec ${n}: ${what} ${mine.length} stanzas in HTML, ${theirs.length} in text`);
      mine.forEach((x, i) => { if (bare(x) !== bare(theirs[i].t)) console.log(`aztec ${n}:${i + 1} ${what} differs:\n  html ${x}\n  text ${theirs[i].t}`); });
    }
    let title = h.enTitle;
    if (AZTEC_TITLES[n]) {
      if (!title.includes(AZTEC_TITLES[n][0])) throw new Error(`aztec ${n}: title fix not found`);
      title = title.replace(...AZTEC_TITLES[n]);
    }
    const enVerses = h.en.map((t, i) => ({ v: String(i + 1), t }));
    for (const [hymn, v, bad, good] of AZTEC_SLIPS) if (hymn === n) {
      const x = enVerses[v - 1];
      if (!x.t.includes(bad)) throw new Error(`aztec ${n}:${v}: slip not found: ${bad}`);
      x.t = x.t.replace(bad, good);
    }
    const nahVerses = h.nah.map((t, i) => ({ v: String(i + 1), t }));
    for (const [hymn, v, bad, good] of NAHUATL_SLIPS) if (hymn === n) {
      const x = nahVerses[v - 1];
      if (!x.t.includes(bad)) throw new Error(`aztec ${n}:${v}: Nahuatl slip not found: ${bad}`);
      x.t = x.t.replace(bad, good);
    }
    en.push({ title, verses: enVerses });
    nah.push({ title: h.nahTitle, verses: nahVerses });
  }
  if (names.length !== 20) throw new Error("aztec: contents");
  await resetVersion("rig-veda-americanus", "brinton");
  await writeBook("rig-veda-americanus", "brinton", "rig-veda-americanus", en, 20);
  await resetVersion("rig-veda-americanus", "nahuatl");
  await writeBook("rig-veda-americanus", "nahuatl", "rig-veda-americanus", nah, 20);
}

// ───────────────────────────── main ─────────────────────────────

const ALL: Record<string, () => Promise<void>> = { kural, kabir, shinran, kashf, aztec };

async function main() {
  const want = process.argv.slice(2);
  for (const w of want) if (!ALL[w]) throw new Error(`unknown job ${w}`);
  for (const [name, fn] of Object.entries(ALL)) if (!want.length || want.includes(name)) await fn();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
