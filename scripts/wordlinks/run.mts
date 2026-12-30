/**
 * Word links pipeline (docs/word-numbers-plan.md), one resumable stage at a time. Pilot: 1 Maccabees in the Spanish AI
 * Deuterocanon (rvr1909-ai-deut) against Brenton's Greek Septuagint (greek).
 *
 *   npx tsx scripts/wordlinks/run.mts <stage> [--version rvr1909-ai-deut] [--book 1ma]
 *
 *   align    writes align/A01-packet.txt ... + align/PROMPT.md: numbered Greek and Spanish words per verse. The
 *            coordinating session runs one Sonnet subagent per batch (a script can't call Claude); each writes A01.tsv.
 *   ingest   reads every A??.tsv, checks each line against the packet (Greek word, Spanish words at the indexes given),
 *            looks each lemma up (Strong's, then STEPBible's extended numbers, else a minted VA-G id), and writes
 *            data/wordlinks/<version>/<book>.json. Lists lemmas it could not place in lemmas/LEMMAS.tsv.
 *   bar      freezes the pass bar into docs/wordlinks-<version>-<book>.md BEFORE any check. Never rewritten.
 *   plant    puts 40 known wrong links (mixed kinds) into the copy the checkers read; the key goes to
 *            ~/.wordlinks-plants/<version>-<book>/ (outside the repo).
 *   check    writes check/C01-packet.txt ... (every verse, plants included) + check/PROMPT.md; rerun after the checkers
 *            wrote C01.tsv ... to score the plants and list real findings in check/candidates.tsv.
 *   apply    applies the ruler's yes rulings (check/RULINGS.tsv) to data/wordlinks.
 *   final    draws a random 100 verses (fixed seed) into final/F01-packet.txt for a fresh reviewer; rerun to score
 *            against the frozen bar once final/F01.tsv (and final/RULINGS.tsv) are in.
 *   build    data/wordlinks → data/strongs/<version>/<book>.json (the reader's tag shape) + data/lexicon/greek-extended.json.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { bookVerses, hash8, ID_RE, makeLookup, readTbesg, rel, tokens, verseOrder, verseTags, type LexRow, type LinkFile, type LinkVerse, type SrcTok } from "./lib.mjs";

const arg = (k: string, d: string) => {
  const i = process.argv.indexOf(k);
  return i > 0 ? process.argv[i + 1] : d;
};
const stage = process.argv[2] ?? "status";
const VERSION = arg("--version", "rvr1909-ai-deut");
const BOOK = arg("--book", "1ma");
const SOURCE = "greek";
/**
 * The pilot (Spanish) gave every Greek word its lemma and number, and those were checked there. The other languages'
 * links of the same book reuse that Greek analysis and only add their own alignment (docs/word-numbers-plan.md).
 */
export const BASE = "rvr1909-ai-deut";
/** Per target: language code, name, and the language's own linking notes (aligners, checkers, rulers, the bar). */
const LANGS: Record<string, { lang: string; name: string; style: string; rules: string; allowed: string }> = {
  "rvr1909-ai-deut": {
    lang: "es",
    name: "Spanish",
    style: "the Reina-Valera 1909",
    rules: "",
    allowed: `whether "de" / "á" goes with a genitive or dative noun, whether a Spanish article with no Greek article is linked`,
  },
  "lsg1910-ai-deut": {
    lang: "fr",
    name: "French",
    style: "the Louis Segond 1910",
    rules: `- Elided words are their own words: "qu’", "l’", "d’", "s’", "n’", "j’" are numbered apart from the word after them. Link each to what it renders (or leave it unlinked).
- "de" / "du" / "des" that only express a Greek genitive belong to that noun ("fils de Philippe": Φιλίππου → "de Philippe"); "à" / "au" / "aux" for a Greek dative with no preposition belong to that noun.
- "du", "des", "au", "aux" are a preposition and an article in one word: they may also render the Greek article (one word can render two Greek words).
- A compound tense is one verb: "eut battu", "avaient été élevés", "s’empara" (a "se" that renders the Greek voice goes with the verb).
- "ne ... pas" / "ne ... point" both belong to οὐ / μή. The impersonal "Il" of "Il arriva" (ἐγένετο) goes with the verb.`,
    allowed: `whether "de" / "à" (or "du", "des", "au", "aux") goes with a genitive or dative noun or its article, whether a French article with no Greek article is linked, whether an impersonal "il" is grouped with its verb`,
  },
  "luther1912-ai-deut": {
    lang: "de",
    name: "German",
    style: "the Luther Bible 1912",
    rules: `- A verb is the whole German verb form, wherever its parts stand: auxiliaries ("hatte geschlagen", "ward ... erzogen") and a separable prefix at the end of the clause ("zog ... aus", "rief ... zusammen"); "sich" that only renders the Greek voice goes with the verb. "es begab sich" for ἐγένετο is all one verb.
- German shows case mostly in the article: the article links to the Greek article it renders; an article that only expresses a Greek genitive or dative with no Greek article ("des Philippus" for Φιλίππου) may go with the noun or be left unlinked.
- A compound noun is one word and links to every Greek word it renders.`,
    allowed: `whether a German article that only marks case (no Greek article) goes with its noun, whether a German article with no Greek article is linked, whether "es" in "es begab sich" or a separable prefix is grouped with its verb`,
  },
  "diodati-ai-deut": {
    lang: "it",
    name: "Italian",
    style: "the Diodati Bible",
    rules: `- Elided words are their own words: "ch’", "l’", "d’", "dell’", "de’" (the apostrophe splits "ch'egli" into "ch" and "egli"). Link each to what it renders (or leave it unlinked).
- "di" / "a" that only express a Greek genitive / dative with no preposition belong to that noun ("re de' Persiani": Περσῶν → "de' Persiani").
- Articulated prepositions ("del", "della", "al", "nel", "dal", "sul", "de'") are a preposition and an article in one word: they may also render the Greek article.
- A compound tense is one verb: "ebbe percosso", "erano stati allevati"; a "si" that only renders the Greek voice goes with the verb. A clitic pronoun joined to a verb ("dandogli") renders both the verb and the pronoun.`,
    allowed: `whether "di" / "a" (or an articulated preposition: del, al, nel, de') goes with a genitive or dative noun or its article, whether an Italian article with no Greek article is linked`,
  },
  "synodal-ai-deut": {
    lang: "ru",
    name: "Russian",
    style: "the Russian Synodal Bible",
    rules: `- Russian has no articles: the Greek article ὁ is almost always unlinked ("-"). Do not link it to a demonstrative unless the Russian really renders it.
- Case is in the ending: there is no separate word for a Greek genitive or dative. Russian prepositions link to the Greek preposition they render.
- A possessive adjective renders the Greek noun ("сын Филиппов": Φιλίππου → "Филиппов"). "И" / "и" → καί; "не" / "ни" → οὐ / μή.
- A verb is the whole Russian verb form, "был" / "будет" with it; "-ся" is part of the word.`,
    allowed: `whether an untranslated Greek article is left unlinked, whether "был" / "было" is grouped with its verb`,
  },
};
const LANG = LANGS[VERSION];
if (!LANG) throw new Error(`no language set up for ${VERSION}: ${Object.keys(LANGS).join(" ")}`);
const TLANG = LANG.lang;
/** Packet label for the target language ("ES", "FR"...). */
const TL = TLANG.toUpperCase();
const REUSE = VERSION !== BASE;
const BOOKNAME: Record<string, string> = { "1ma": "1 Maccabees" };
const BOOK_NAME = BOOKNAME[arg("--book", "1ma")] ?? arg("--book", "1ma");
const DIR = rel(".cache-translate", "wordlinks", `${VERSION}-${BOOK}`);
const DATA = rel("data", "wordlinks", VERSION, `${BOOK}.json`);
const RECORD = rel("docs", `wordlinks-${VERSION}-${BOOK}.md`);
const KEYDIR = path.join(homedir(), ".wordlinks-plants", `${VERSION}-${BOOK}`);
const sub = (d: string) => {
  const p = path.join(DIR, d);
  mkdirSync(p, { recursive: true });
  return p;
};

const greek = bookVerses(SOURCE, BOOK);
const target = bookVerses(VERSION, BOOK);
const keys = [...greek.keys()].filter((k) => target.has(k)).sort(verseOrder);

/* ---------------------------------------------------------------- align */

const fmtToks = (text: string, lang: string) =>
  tokens(text, lang)
    .map((t, i) => `${i + 1} ${t.w}`)
    .join(" · ");

function batches(max: number): string[][] {
  const out: string[][] = [];
  let cur: string[] = [];
  let n = 0;
  for (const k of keys) {
    const size = tokens(greek.get(k)!, "grc").length;
    if (cur.length && n + size > max) {
      out.push(cur);
      cur = [];
      n = 0;
    }
    cur.push(k);
    n += size;
  }
  if (cur.length) out.push(cur);
  return out;
}

function align() {
  if (REUSE) return alignReuse();
  const d = sub("align");
  const bs = batches(1350);
  bs.forEach((b, i) => {
    const id = `A${String(i + 1).padStart(2, "0")}`;
    const body = b.map((k) => `## ${k}\nGR text: ${greek.get(k)}\nES text: ${target.get(k)}\nGR: ${fmtToks(greek.get(k)!, "grc")}\nES: ${fmtToks(target.get(k)!, TLANG)}\n`);
    writeFileSync(path.join(d, `${id}-packet.txt`), `# Batch ${id}: ${b.length} verses, ${b[0]} to ${b[b.length - 1]}\n\n${body.join("\n")}`);
  });
  writeFileSync(path.join(d, "PROMPT.md"), ALIGN_PROMPT(d));
  console.log(`align: ${bs.length} packets in ${path.relative(ROOT_REL, d)} (${keys.length} verses)`);
}
const ROOT_REL = rel();

const ALIGN_PROMPT = (d: string) => `# Word alignment: 1 Maccabees, Greek (Brenton's Septuagint) to Spanish (our AI translation in the style of the Reina-Valera 1909)

You align every Greek word of each verse to the Spanish word(s) that render it, and give each Greek word its dictionary form
(lemma). Work ONLY from the Greek and Spanish in your packet. Do not look anything up and do not use other files.

Your packet: ${d.replace(/\\/g, "/")}/<BATCH>-packet.txt. Write your answer to ${d.replace(/\\/g, "/")}/<BATCH>.tsv.

Each verse in the packet gives the Greek and Spanish text, then the words numbered:
  GR: 1 ΚΑΙ · 2 ἐγένετο · 3 μετὰ ...
  ES: 1 Y · 2 ACONTECIÓ · 3 después ...

## Output: one line per Greek word, in order, EVERY Greek word (tab-separated, no header)
  verse<TAB>greek#<TAB>greek word as printed<TAB>lemma<TAB>spanish#s<TAB>spanish words
Example:
  1:1	1	ΚΑΙ	καί	1	Y
  1:1	2	ἐγένετο	γίνομαι	2	ACONTECIÓ
  1:1	4	τὸ	ὁ	-	-
  1:1	5	πατάξαι	πατάσσω	18 19	hubo herido
- spanish#s: the numbers from the ES line, space-separated, in any order; "-" when no Spanish word renders it.
- spanish words: the same words, as printed, in the same order as the numbers ("-" when none). The script checks them.
- After the last verse write a line: #DONE <number of verses>

## Lemma (dictionary form), polytonic Greek with accents, as in LSJ / BDAG / Abbott-Smith
- Verbs: 1st person singular present indicative active (πατάσσω, βασιλεύω); deponents in -ομαι (γίνομαι, ἔρχομαι); -μι verbs (δίδωμι, ἵστημι); εἰμί for "be".
- Nouns: nominative singular (πόλεμος, γῆ, ὀχύρωμα); plural-only words as their dictionary gives them.
- Adjectives and participles used as adjectives: masculine nominative singular (πολύς, μέγας). A participle is the verb's lemma.
- Article: ὁ. Pronouns: ἐγώ, σύ, αὐτός, οὗτος, ἐκεῖνος, ὅς, τίς, τις, ἑαυτοῦ. Elided words: the full word (ἀντʼ → ἀντί, δʼ → δέ, ἐπʼ → ἐπί, μετʼ → μετά).
- Names: the nominative as the Greek writes it in this book (Ἀλέξανδρος, Ἀντίοχος, Ἰούδας, Ἰωνάθαν, Σίμων, Ματταθίας); indeclinable names exactly as printed but with the accent the text has. A gentilic (Περσῶν) is its own lemma (Πέρσης).
- Numbers written as words: their lemma (εἷς, δύο, τρεῖς, ἑκατόν, χίλιοι, μύριοι).

## Linking rules
1. Link a Greek word to every Spanish word that renders it: a verb to its whole Spanish verb form, auxiliaries included ("hubo herido", "había sido"), and to the reflexive "se" when that "se" only renders the Greek voice; a noun to its noun.
2. Spanish words that only express the Greek word's case or form, with no Greek word of their own, belong to that Greek word: "de" for a genitive (Φιλίππου → "de Filipo"), "á" / "para" for a dative, when the Greek has no preposition there.
   But a Spanish "á" that only marks a direct object (the "personal a": "mató á Darío", τὸν Δαρεῖον is accusative)
   renders nothing in the Greek: leave it unlinked (learned from 1 Maccabees, Dec 29: it was the main fault).
3. The Greek article ὁ links to the Spanish article (or "del" / "al") that renders it; a Spanish article with no Greek article stays unlinked (unless rule 2). An untranslated Greek article: "-".
4. καί → "y" / "e" / "Y"; an untranslated καί or particle (δέ, γάρ, οὖν, τε): "-" if nothing renders it.
5. One Spanish word can render two Greek words (enclitics: "fuéronle" ← ἐγένοντο + αὐτῷ; "del" ← ἐκ + τοῦ): give it to both.
6. Words the Spanish adds for sense (no Greek behind them) stay unlinked. Do not force a link: a missing link is better than a wrong one.
7. Spanish subject pronouns ("él", "ellos") link to αὐτός etc. only when the Greek has the pronoun.

Be exact: a wrong pair is worse than a missing one. Every Greek word gets a line, even when unlinked.
`;

/* ---------------------------------------------------------------- align, reusing the pilot's Greek analysis */

/** The pilot's link file for this book: its Greek words, lemmas and numbers are reused (checked there). */
const BASE_FILE = rel("data", "wordlinks", BASE, `${BOOK}.json`);
const baseLinks = (): LinkFile => JSON.parse(readFileSync(BASE_FILE, "utf8"));

/** "1 ΚΑΙ (καί) · 2 ἐγένετο (γίνομαι) · ...": the Greek words with the lemmas already given. */
const fmtGreekLemmas = (v: LinkVerse) => v.src.map(([w, lemma], i) => `${i + 1} ${w}${lemma && lemma !== w ? ` (${lemma})` : ""}`).join(" · ");

function alignReuse() {
  const d = sub("align");
  const base = baseLinks();
  const stale = keys.filter((k) => !base.verses[k] || base.verses[k].sh !== hash8(greek.get(k)!));
  if (stale.length) throw new Error(`the pilot's Greek analysis does not match today's Greek in ${stale.length} verses (${stale.slice(0, 5).join(" ")})`);
  const bs = batches(1850);
  bs.forEach((b, i) => {
    const id = `A${String(i + 1).padStart(2, "0")}`;
    const body = b.map((k) => `## ${k}\nGR text: ${greek.get(k)}\n${TL} text: ${target.get(k)}\nGR: ${fmtGreekLemmas(base.verses[k])}\n${TL}: ${fmtToks(target.get(k)!, TLANG)}\n`);
    writeFileSync(path.join(d, `${id}-packet.txt`), `# Batch ${id}: ${b.length} verses, ${b[0]} to ${b[b.length - 1]}\n\n${body.join("\n")}`);
  });
  writeFileSync(path.join(d, "PROMPT.md"), ALIGN_PROMPT_REUSE(d));
  console.log(`align: ${bs.length} packets in ${path.relative(ROOT_REL, d)} (${keys.length} verses; Greek lemmas reused from ${BASE})`);
}

const ALIGN_PROMPT_REUSE = (d: string) => `# Word alignment: ${BOOK_NAME}, Greek (Brenton's Septuagint) to ${LANG.name} (our AI translation in the style of ${LANG.style})

You align every Greek word of each verse to the ${LANG.name} word(s) that render it. The Greek words' dictionary forms
(lemmas) are already given in brackets; you only link. Work ONLY from the Greek and ${LANG.name} in your packet. Do not look
anything up and do not use other files.

Your packet: ${d.replace(/\\/g, "/")}/<BATCH>-packet.txt. Write your answer to ${d.replace(/\\/g, "/")}/<BATCH>.tsv.

Each verse in the packet gives the Greek and ${LANG.name} text, then the words numbered:
  GR: 1 ΚΑΙ (καί) · 2 ἐγένετο (γίνομαι) · 3 μετὰ (μετά) ...
  ${TL}: 1 ... · 2 ... · 3 ...

## Output: one line per Greek word THAT HAS A RENDERING (tab-separated, no header)
  verse<TAB>greek#<TAB>greek word as printed<TAB>${TLANG} #s<TAB>${TLANG} words
Example (Spanish):
  1:1	1	ΚΑΙ	1	Y
  1:1	5	πατάξαι	18 19	hubo herido
- ${TLANG} #s: the numbers from the ${TL} line, space-separated; ${TLANG} words: the same words, as printed, in the same order. The script checks both.
- A Greek word with no rendering: no line. Every verse has at least one line.
- After the last verse write a line: #DONE <number of verses>
- The file is long: write it in parts if you need to (append), but in verse order.

## Linking rules
1. Link a Greek word to every ${LANG.name} word that renders it: a verb to its whole verb form, auxiliaries included; a noun to its noun.
2. ${LANG.name} words that only express the Greek word's case, with no Greek word of their own, belong to that Greek word (see the ${LANG.name} notes).
3. The Greek article ὁ links to the article (or article inside a contracted word) that renders it; an article with no Greek article stays unlinked. An untranslated Greek article: no line.
4. καί → "and"; an untranslated καί or particle (δέ, γάρ, οὖν, τε): no line.
5. One ${LANG.name} word can render two Greek words (a contracted preposition + article; a verb with a joined pronoun): give it to both.
6. Words the ${LANG.name} adds for sense (no Greek behind them) stay unlinked. Do not force a link: a missing link is better than a wrong one.
7. Subject pronouns link to αὐτός etc. only when the Greek has the pronoun. Object pronouns the Greek doesn't have stay unlinked.
8. The ${LANG.name} sometimes paraphrases: link a phrase to the Greek word it renders as a whole, or leave it unlinked; never guess.

## ${LANG.name} notes
${LANG.rules}

## What the French check found (Dec 30): the aligners' most common faults, avoid them
- Content words left unlinked when the translation renders them in an idiom or a longer phrase: link the whole phrase
  ("engagèrent le combat" ← συνῆψαν; "blessés à mort" ← τραυματίαι; "avant-hier" ← τρίτην ἡμέραν; "devant" ← κατὰ πρόσωπον;
  "répondit" ← ἀποκριθεὶς + εἶπεν). Every Greek noun, verb, adjective, adverb, name, number and pronoun should have a
  line unless the translation really leaves it out.
- Greek pronouns rendered by small words: object, possessive and adverbial pronouns ("leur", "y", "en", "son") render
  αὐτός / ἑαυτοῦ etc.; link them.
- καί linked to the wrong "and": count the "and"s and the καί's in order; a καί the translation drops gets no line, and
  never link καί to a pronoun or a verb.
- A substantival article (οἱ "those who") links to the word that renders it ("ceux"); a preposition the translation
  uses for a Greek dative belongs to that noun, not to its article.
- From the French samples: every word of a negation belongs to the Greek negative ("ne ... personne", "ne ... aucune",
  "n'en sortait": both "ne" and the second word go with οὐ / οὐδείς); a relative pronoun the translation uses for a
  Greek participle ("qui rugit" ← ἐρευγόμενος) goes with the participle; an object pronoun the translation adds ("l'apprit")
  stays unlinked; a verb the translation repeats for a second object renders the same Greek verb.

Be exact: a wrong pair is worse than a missing one. Check each number against the ${TL} line before you write it.
`;

/** The reuse aligners' lines: verse, Greek #, Greek word, target #s, target words (only linked Greek words). */
function readTsvReuse(f: string): { rows: Row[]; done: boolean; bad: string[] } {
  const rows: Row[] = [];
  const bad: string[] = [];
  let done = false;
  for (const raw of readFileSync(f, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (/^#DONE/.test(line)) {
      done = true;
      continue;
    }
    if (line.startsWith("#")) continue;
    const c = raw.split("\t").map((x) => x.trim());
    if (c.length < 4) {
      bad.push(`short line: ${line}`);
      continue;
    }
    const es = c[3] === "-" || c[3] === "" ? [] : c[3].split(/[\s,]+/).map(Number);
    if (es.some((n) => !Number.isInteger(n))) {
      bad.push(`bad numbers: ${line}`);
      continue;
    }
    rows.push({ k: c[0].replace(/^1ma\s+/i, ""), gi: Number(c[1]), gw: c[2], lemma: "", es, esw: c[4] ?? "" });
  }
  return { rows, done, bad };
}

function ingestReuse() {
  const d = sub("align");
  const base = baseLinks();
  const files = readdirSync(d).filter((f) => /^A\d+\.tsv$/.test(f)).sort();
  const packets = readdirSync(d).filter((f) => /^A\d+-packet\.txt$/.test(f)).sort();
  const got = new Map<string, Row[]>();
  const problems: string[] = [];
  for (const f of files) {
    const { rows, done, bad } = readTsvReuse(path.join(d, f));
    if (!done) problems.push(`${f}: no #DONE line`);
    for (const b of bad) problems.push(`${f}: ${b}`);
    for (const r of rows) got.set(r.k, [...(got.get(r.k) ?? []), r]);
  }
  const verses: Record<string, LinkVerse> = {};
  const missingVerses: string[] = [];
  let gtoks = 0, linked = 0, links = 0, dup = 0;
  for (const k of keys) {
    const bv = base.verses[k];
    const st = tokens(target.get(k)!, TLANG);
    const rows = got.get(k);
    if (!rows) missingVerses.push(k);
    const src: SrcTok[] = bv.src.map((t) => [...t] as SrcTok);
    const l: number[][] = [];
    for (const r of rows ?? []) {
      const i = r.gi - 1;
      if (!src[i] || fold(src[i][0]) !== fold(r.gw)) {
        problems.push(`${k} #${r.gi}: Greek word "${r.gw}" is not word ${r.gi} ("${src[i]?.[0] ?? "none"}")`);
        continue;
      }
      if (!r.es.length) continue;
      const words = r.es.map((n) => st[n - 1]?.w ?? "?");
      if (r.es.some((n) => !st[n - 1]) || (r.esw && r.esw !== "-" && fold(words.join(" ")) !== fold(r.esw.replace(/[,;]/g, " ").replace(/\s+/g, " ").trim()))) {
        problems.push(`${k} #${r.gi} ${r.gw}: ${LANG.name} ${r.es.join(" ")} = "${words.join(" ")}", the line says "${r.esw}"`);
        continue;
      }
      if (l.some(([j]) => j === i)) {
        dup++;
        problems.push(`${k} #${r.gi} ${r.gw}: two lines for one Greek word (the second dropped)`);
        continue;
      }
      l.push([i, ...[...new Set(r.es)].sort((a, b) => a - b).flatMap((n) => [st[n - 1].s, st[n - 1].e])]);
      links += r.es.length;
    }
    l.sort((a, b) => a[0] - b[0]);
    gtoks += src.length;
    linked += l.length;
    verses[k] = { h: hash8(target.get(k)!), sh: bv.sh, src, l };
  }
  const file: LinkFile = {
    schema: 1,
    version: VERSION,
    book: BOOK,
    source: base.source,
    target: { version: VERSION, lang: TLANG },
    ids: base.ids,
    made: `AI-made (Claude ${arg("--aligner", "Sonnet")} aligners, ${new Date().toISOString().slice(0, 10)}), from the Greek and ${LANG.name} only; the Greek words' lemmas and numbers are the ones made and checked for the Spanish links (${BASE}); see docs/wordlinks-${VERSION}-${BOOK}.md`,
    check: checkText(checkResults()),
    verses,
  };
  if (existsSync(DATA) && !process.argv.includes("--force")) {
    console.log(`ingest: ${path.relative(ROOT_REL, DATA)} exists (fixes may be applied to it); --force to overwrite`);
  } else {
    mkdirSync(path.dirname(DATA), { recursive: true });
    writeFileSync(DATA, serialize(file));
  }
  writeFileSync(path.join(DIR, "ingest-problems.txt"), problems.join("\n") + "\n");
  console.log(`ingest: ${files.length}/${packets.length} batches, ${Object.keys(verses).length}/${keys.length} verses, ${gtoks} Greek words, ${linked} linked (${((linked / Math.max(1, gtoks)) * 100).toFixed(1)}%), ${links} ${LANG.name} word links`);
  console.log(`  ${problems.length} problems (ingest-problems.txt)${dup ? ` incl. ${dup} duplicate lines` : ""}${missingVerses.length ? `; verses with no lines: ${missingVerses.slice(0, 10).join(" ")}${missingVerses.length > 10 ? ` (+${missingVerses.length - 10})` : ""}` : ""}`);
}

/* ---------------------------------------------------------------- ingest */

type Row = { k: string; gi: number; gw: string; lemma: string; es: number[]; esw: string };
function readTsv(f: string): { rows: Row[]; done: boolean; bad: string[] } {
  const rows: Row[] = [];
  const bad: string[] = [];
  let done = false;
  for (const raw of readFileSync(f, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (/^#DONE/.test(line)) {
      done = true;
      continue;
    }
    if (line.startsWith("#")) continue;
    const c = raw.split("\t").map((x) => x.trim());
    if (c.length < 5) {
      bad.push(`short line: ${line}`);
      continue;
    }
    const k = c[0].replace(/^1ma\s+/i, "");
    const es = c[4] === "-" || c[4] === "" ? [] : c[4].split(/[\s,]+/).map(Number);
    if (es.some((n) => !Number.isInteger(n))) {
      bad.push(`bad numbers: ${line}`);
      continue;
    }
    rows.push({ k, gi: Number(c[1]), gw: c[2], lemma: c[3].normalize("NFC"), es, esw: c[5] ?? "" });
  }
  return { rows, done, bad };
}

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function ingest() {
  if (REUSE) return ingestReuse();
  const d = sub("align");
  const lookup = makeLookup();
  const fixes = readLemmaFixes();
  const files = readdirSync(d).filter((f) => /^A\d+\.tsv$/.test(f)).sort();
  const packets = readdirSync(d).filter((f) => /^A\d+-packet\.txt$/.test(f)).sort();
  const got = new Map<string, Row[]>();
  const problems: string[] = [];
  for (const f of files) {
    const { rows, done, bad } = readTsv(path.join(d, f));
    if (!done) problems.push(`${f}: no #DONE line`);
    for (const b of bad) problems.push(`${f}: ${b}`);
    for (const r of rows) got.set(r.k, [...(got.get(r.k) ?? []), r]);
  }
  const minted = readMinted();
  const verses: Record<string, LinkVerse> = {};
  const unplaced = new Map<string, { n: number; where: string[]; cands: string[] }>();
  const loose = new Map<string, number>();
  let links = 0, gtoks = 0, linked = 0;
  const missingVerses: string[] = [];
  const how = new Map<string, number>();
  for (const k of keys) {
    const gt = tokens(greek.get(k)!, "grc");
    const st = tokens(target.get(k)!, TLANG);
    const rows = got.get(k);
    if (!rows) {
      missingVerses.push(k);
      continue;
    }
    const src: SrcTok[] = gt.map((t) => [t.w, "", ""]);
    const l: number[][] = [];
    for (const r of rows) {
      const i = r.gi - 1;
      if (!gt[i] || fold(gt[i].w) !== fold(r.gw)) {
        problems.push(`${k} #${r.gi}: Greek word "${r.gw}" is not word ${r.gi} ("${gt[i]?.w ?? "none"}")`);
        continue;
      }
      const lemma = fixes.get(`${k}|${r.gi}`) ?? fixes.get(r.lemma) ?? r.lemma;
      src[i][1] = lemma;
      const lk = lookup(lemma);
      const id = resolveId(lk, minted.get(lemma));
      how.set(lk.id ? lk.how : id ? "minted" : lk.how, (how.get(lk.id ? lk.how : id ? "minted" : lk.how) ?? 0) + 1);
      if (lk.id && (lk.how === "strongs-loose" || lk.how === "step-loose")) loose.set(`${lemma}\t${lk.id}`, (loose.get(`${lemma}\t${lk.id}`) ?? 0) + 1);
      if (!id) {
        const u = unplaced.get(lemma) ?? { n: 0, where: [], cands: "cands" in lk ? lk.cands : [] };
        u.n++;
        if (u.where.length < 3) u.where.push(`${k}#${r.gi} ${r.gw}`);
        unplaced.set(lemma, u);
      }
      src[i][2] = id;
      if (!r.es.length) continue;
      const words = r.es.map((n) => st[n - 1]?.w ?? "?");
      if (r.es.some((n) => !st[n - 1]) || (r.esw && r.esw !== "-" && fold(words.join(" ")) !== fold(r.esw.replace(/[,;]/g, " ").replace(/\s+/g, " ").trim()))) {
        problems.push(`${k} #${r.gi} ${r.gw}: Spanish ${r.es.join(" ")} = "${words.join(" ")}", the line says "${r.esw}"`);
        continue;
      }
      const sp = [...new Set(r.es)].sort((a, b) => a - b).flatMap((n) => [st[n - 1].s, st[n - 1].e]);
      l.push([i, ...sp]);
      links += r.es.length;
    }
    gtoks += gt.length;
    linked += l.length;
    verses[k] = { h: hash8(target.get(k)!), sh: hash8(greek.get(k)!), src, l };
  }
  const file: LinkFile = {
    schema: 1,
    version: VERSION,
    book: BOOK,
    source: { version: SOURCE, lang: "grc", edition: "Brenton's Septuagint Greek (public domain), as in data/texts/bible/greek" },
    target: { version: VERSION, lang: TLANG },
    ids: "Strong's Greek numbers (G1-G5624); STEPBible extended Strong's (G6000+, G20000+; TBESG, CC BY 4.0, Tyndale House / STEPBible.org); VA-G0001+ minted here (CC0) for words neither has",
    made: "AI-made (Claude Sonnet aligners, Dec 29 2026), from the Greek and Spanish only; see docs/wordlinks-rvr1909-ai-deut-1ma.md",
    check: checkText(checkResults()),
    verses,
  };
  if (existsSync(DATA) && !process.argv.includes("--force")) {
    console.log(`ingest: ${path.relative(ROOT_REL, DATA)} exists (fixes may be applied to it); --force to overwrite`);
  } else {
    mkdirSync(path.dirname(DATA), { recursive: true });
    writeFileSync(DATA, serialize(file));
  }
  const ld = sub("lemmas");
  writeFileSync(
    path.join(ld, "LEMMAS.tsv"),
    [...unplaced].sort((a, b) => b[1].n - a[1].n).map(([lemma, u]) => `${lemma}\t${u.n}\t${u.where.join("; ")}\t${u.cands.join(" ")}`).join("\n") + "\n",
  );
  writeFileSync(path.join(ld, "LOOSE.tsv"), [...loose].map(([k, n]) => `${k}\t${n}`).join("\n") + "\n");
  writeFileSync(path.join(DIR, "ingest-problems.txt"), problems.join("\n") + "\n");
  console.log(
    `ingest: ${files.length}/${packets.length} batches, ${Object.keys(verses).length}/${keys.length} verses, ${gtoks} Greek words, ${linked} linked (${((linked / Math.max(1, gtoks)) * 100).toFixed(1)}%), ${links} Spanish word links`,
  );
  console.log(`  lemma lookup: ${[...how].map(([h, n]) => `${h} ${n}`).join(", ")}; ${unplaced.size} lemmas unplaced (lemmas/LEMMAS.tsv)`);
  console.log(`  ${problems.length} problems (ingest-problems.txt)${missingVerses.length ? `; missing verses: ${missingVerses.slice(0, 10).join(" ")}` : ""}`);
}

/** An exact lexicon match first, then an id we minted (the ruler's call over a loose match), then a loose match. */
function resolveId(lk: ReturnType<ReturnType<typeof makeLookup>>, minted: string | undefined): string {
  if (lk.id && (lk.how === "strongs" || lk.how === "step")) return lk.id;
  return minted || lk.id || "";
}

/** Lemma corrections ruled in lemmas/FIXES.tsv: "lemma<TAB>corrected" or "1:5|3<TAB>corrected" (one place). */
function readLemmaFixes(): Map<string, string> {
  const f = path.join(DIR, "lemmas", "FIXES.tsv");
  const m = new Map<string, string>();
  if (!existsSync(f)) return m;
  for (const line of readFileSync(f, "utf8").split(/\r?\n/)) {
    const [a, b] = line.split("\t");
    if (a && b && !a.startsWith("#")) m.set(a.trim().normalize("NFC"), b.trim().normalize("NFC"));
  }
  return m;
}

/** Ids we mint (data/lexicon/greek-va.json): lemma → VA-G0001..., with an AI-written gloss saying so. */
function readMinted(): Map<string, string> {
  const f = rel("data", "lexicon", "greek-va.json");
  const m = new Map<string, string>();
  if (!existsSync(f)) return m;
  for (const [id, e] of Object.entries(JSON.parse(readFileSync(f, "utf8")) as Record<string, { lemma: string }>)) m.set(e.lemma.normalize("NFC"), id);
  return m;
}

export function serialize(f: LinkFile): string {
  const { verses, ...head } = f;
  const body = Object.keys(verses)
    .sort(verseOrder)
    .map((k) => `${JSON.stringify(k)}:${JSON.stringify(verses[k])}`);
  return `${JSON.stringify(head, null, 1).replace(/\n}$/, "")},\n"verses":{\n${body.join(",\n")}\n}}\n`;
}
const loadLinks = (): LinkFile => JSON.parse(readFileSync(DATA, "utf8"));

/* ---------------------------------------------------------------- the readable form checkers see */

/** One verse's links as lines: "5 πατάξαι (πατάσσω G3960) → hubo@18 herido@19". */
function readable(k: string, v: LinkVerse): string[] {
  const st = tokens(target.get(k)!, TLANG);
  const at = (s: number) => st.findIndex((t) => t.s === s) + 1;
  const tgt = new Map<number, string>();
  for (const [i, ...sp] of v.l) {
    const ws: string[] = [];
    for (let j = 0; j + 1 < sp.length; j += 2) ws.push(`${target.get(k)!.slice(sp[j], sp[j + 1])}@${at(sp[j])}`);
    tgt.set(i, ws.join(" "));
  }
  return v.src.map(([w, lemma, id], i) => `${i + 1} ${w} (${lemma || "?"} ${id || "-"}) → ${tgt.get(i) ?? "—"}`);
}

/* ---------------------------------------------------------------- bar */

type Bar = { frozenAt: string; plants: number; plantCatchMin: number; finalN: number; finalMaxWrong: number; text: string };
const STATE = path.join(DIR, "state.json");
type Round = { round: string; flagged: number; wrong: number; n: number; pass: boolean; at: string };
type State = { bar?: Bar; plantsAt?: string; plants?: { caught: number; of: number }; rounds?: Round[] };
const state = (): State => (existsSync(STATE) ? JSON.parse(readFileSync(STATE, "utf8")) : {});

/**
 * The link file's "check" line, written from the recorded results (state.json: the plants' score and each sample
 * round), never by hand: ingest, apply, final and build all put it back, so a rebuild can't lose or soften it.
 */
/**
 * The committed check results (no answer keys): data/wordlinks/<version>/<book>.check.json. Written from state.json
 * when this machine has it; read back on a fresh clone (state.json is git-ignored), so the link file's check line is
 * the same either way.
 */
const CHECK_FILE = rel("data", "wordlinks", VERSION, `${BOOK}.check.json`);
type CheckFile = { schema: 1; version: string; book: string; bar: Omit<Bar, "text">; plants?: { caught: number; of: number }; rounds: Round[]; record: string };
function checkResults(): State {
  const st = state();
  if (st.bar) {
    const { text: _t, ...bar } = st.bar;
    void _t;
    const out: CheckFile = { schema: 1, version: VERSION, book: BOOK, bar, plants: st.plants, rounds: st.rounds ?? [], record: `docs/wordlinks-${VERSION}-${BOOK}.md` };
    mkdirSync(path.dirname(CHECK_FILE), { recursive: true });
    writeFileSync(CHECK_FILE, JSON.stringify(out, null, 1) + "\n");
    return st;
  }
  if (!existsSync(CHECK_FILE)) return {};
  const c: CheckFile = JSON.parse(readFileSync(CHECK_FILE, "utf8"));
  return { bar: { ...c.bar, text: "" }, plants: c.plants, rounds: c.rounds };
}

function checkText(st: State): string {
  if (!st.bar) return "not checked yet";
  const parts = [`AI-made and AI-checked (Claude Sonnet and Opus, one model family); no person has checked these links. Pass bar frozen ${st.bar.frozenAt.slice(0, 16).replace("T", " ")} UTC, before any check: plants caught >= ${Math.ceil(st.bar.plants * st.bar.plantCatchMin)}/${st.bar.plants}, then at most ${st.bar.finalMaxWrong} confirmed wrong links in a random ${st.bar.finalN} verses.`];
  if (st.plants) parts.push(`Plants caught ${st.plants.caught}/${st.plants.of}.`);
  for (const r of st.rounds ?? []) {
    // final, final2: the bar's rounds; final-strict: a check added after a PASS (a new sample, a stricter reader)
    const added = !/^final\d*$/.test(r.round);
    const label = added ? `Added check (${r.round.replace(/^final-/, "")}, a new sample)` : `Round ${r.round === "final" ? 1 : r.round.replace(/^final/, "")} sample`;
    parts.push(`${label}: ${r.wrong} confirmed wrong in ${r.n} verses: ${r.pass ? "PASS (rulers differ at the edges: a stricter count could have failed; see the record)" : added ? "FAIL (so this language is held)" : "FAIL (every verse then read again)"}.`);
  }
  if (!(st.rounds ?? []).some((r) => r.pass)) parts.push("Not passed yet.");
  return parts.join(" ") + " Record: docs/wordlinks-" + VERSION + "-" + BOOK + ".md";
}
/** Put the recorded check result into the link file (only that field changes). */
function writeCheck() {
  if (!existsSync(DATA)) return;
  const f = loadLinks();
  const c = checkText(checkResults());
  if (f.check !== c) {
    f.check = c;
    writeFileSync(DATA, serialize(f));
  }
}
const saveState = (s: object) => writeFileSync(STATE, JSON.stringify(s, null, 1));

const WRONG = REUSE
  ? `A "wrong link" is one of: (a) a ${LANG.name} word linked to a Greek word it does not render (wrong pair, including a link
to the neighbouring word); (b) a Greek word's lemma or number that is not the dictionary form of that word in this verse
(wrong lemma); (c) a content word (noun, verb, adjective, adverb, name, number, pronoun) left unlinked on either side when
its counterpart is clearly there (missing link). Not counted as wrong: grammar-word choices the rules allow either way
(${LANG.allowed}, an untranslated article, καί or particle left unlinked, an auxiliary verb or reflexive word grouped
or not), and readings where a reviewer and the ruler agree the ${LANG.name} itself is unclear. Each one counts once however
many words it touches.`
  : `A "wrong link" is one of: (a) a Spanish word linked to a Greek word it does not render (wrong pair, including a link
to the neighbouring word); (b) a Greek word's lemma or number that is not the dictionary form of that word in this verse
(wrong lemma); (c) a content word (noun, verb, adjective, adverb, name, number, pronoun) left unlinked on either side when
its counterpart is clearly there (missing link). Not counted as wrong: grammar-word choices the rules allow either way
(whether "de" / "á" goes with a genitive or dative noun, whether a Spanish article with no Greek article is linked, an
untranslated article, καί or particle left unlinked, an auxiliary verb or reflexive "se" grouped or not), and readings
where a reviewer and the ruler agree the Spanish itself is unclear. Each one counts once however many words it touches.`;
/** The linking rules, as the checkers and rulers are told them. */
const RULES_SHORT = REUSE
  ? `a verb links to its whole ${LANG.name} verb form (auxiliaries, a reflexive word that renders the voice); words that only
render a Greek case belong to that noun; the article ὁ links to the article that renders it; καί → "and"; a ${LANG.name}
word can render two Greek words (a preposition joined to an article, a verb with a joined pronoun); words added for sense
stay unlinked. ${LANG.name} notes:
${LANG.rules}`
  : `a verb links to its whole Spanish verb form (auxiliaries, a "se" that renders
the voice); "de" / "á" that only render a Greek genitive / dative belong to that noun; the article ὁ links to the Spanish
article that renders it; καί → "y"; a Spanish word can render two Greek words ("del" ← ἐκ + τοῦ); words added for sense
stay unlinked.`;

function bar() {
  const s = state();
  if (s.bar) return console.log("bar already frozen:\n" + s.bar.text);
  const b: Bar = { frozenAt: new Date().toISOString(), plants: 40, plantCatchMin: 0.9, finalN: 100, finalMaxWrong: 2, text: "" };
  b.text =
    (REUSE
      ? `Pass bar, frozen ${b.frozenAt.slice(0, 16).replace("T", " ")} UTC, after the alignment packets were written and before ` +
        `any aligner or checker ran. The Greek words' lemmas and numbers are reused from the Spanish links of this book ` +
        `(${BASE}, checked there); the ${LANG.name} alignment is new and is checked here to the same bar as the Spanish, ` +
        `lemmas included:\n\n`
      : `Pass bar, frozen ${b.frozenAt.slice(0, 16).replace("T", " ")} UTC, before any check ran (the alignment itself was ` +
        `drafted before this, by Claude Sonnet aligners, and was not looked at verse by verse before freezing):\n\n`) +
    `1. Planted-error control: ${b.plants} known wrong links of mixed kinds (wrong pair, link moved to the next word, wrong ` +
    `lemma/number, content link dropped, grammar word linked to a content word) are hidden in the copy the full-check ` +
    `reviewers read. They must catch at least ${b.plantCatchMin * 100}% (${Math.ceil(b.plants * b.plantCatchMin)} of ${b.plants}). ` +
    `If fewer, the batches with a missed plant are read again by new reviewers, and the shortfall is reported.\n` +
    `2. Full check: every verse is read by a checker that did not align it (Claude Sonnet, fresh), from the Greek and ` +
    `${LANG.name} only. Every finding is ruled yes/no by a Claude Opus ruler; yes rulings are applied.\n` +
    `3. Final sample: ${b.finalN} verses drawn at random (fixed seed, after the fixes) are read by another fresh reviewer ` +
    `(Claude Opus), whose findings are ruled by a fresh Opus ruler. PASS if at most ${b.finalMaxWrong} confirmed wrong links ` +
    `in the ${b.finalN} verses. FAIL means another full pass over every verse by new checkers, then a new sample (new seed) ` +
    `against this same bar; each round is reported.${REUSE ? " A second FAIL holds this language: it is not shipped." : ""}\n\n${WRONG}\n\nThe answer key for the plants is kept outside the ` +
    `repository (~/.wordlinks-plants/). This bar is not moved after results are seen. All reviewers are Claude ` +
    `(one model family): their blind spots can line up, and no person has checked these links.`;
  writeRecordSection("bar", `## The frozen pass bar\n\n${b.text}`);
  saveState({ ...s, bar: b });
  console.log(b.text);
}

function writeRecordSection(tag: string, body: string) {
  const start = `<!-- wordlinks:${tag} -->`;
  const end = `<!-- /wordlinks:${tag} -->`;
  let doc = existsSync(RECORD) ? readFileSync(RECORD, "utf8") : `# Word links: ${BOOK} in ${VERSION}\n\nThe record of how the word links (word numbers) for this book were made and checked. Plan: docs/word-numbers-plan.md.\n`;
  if (doc.includes(start)) {
    if (tag === "bar") throw new Error("the bar is frozen: never rewritten");
    doc = doc.replace(new RegExp(`${start}[\\s\\S]*?${end}`), `${start}\n${body}\n${end}`);
  } else doc += `\n${start}\n${body}\n${end}\n`;
  writeFileSync(RECORD, doc);
}

/* ---------------------------------------------------------------- plants */

function mulberry(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hashNum = (s: string) => parseInt(hash8(s), 16);

const GRAMMAR = new Set(["ὁ", "καί", "δέ", "γάρ", "οὖν", "τε", "μέν", "ἐν", "εἰς", "ἐκ", "ἐπί", "πρός", "ἀπό", "διά", "μετά", "κατά", "ὑπό", "περί", "παρά", "ὅτι", "ὡς", "ἵνα", "ἄν", "οὐ", "μή", "αὐτός", "ὅς"]);
type Plant = { k: string; gi: number; kind: string; was: string; now: string };

function plant() {
  const s = state();
  if (!s.bar) throw new Error("freeze the bar first (bar)");
  mkdirSync(KEYDIR, { recursive: true });
  const keyFile = path.join(KEYDIR, "plants.json");
  if (existsSync(keyFile)) return console.log("plants already set:", keyFile);
  const f = loadLinks();
  const rnd = mulberry(hashNum(`${VERSION}|${BOOK}|plant`));
  const pick = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];
  const kinds = [...Array(12).fill("swap"), ...Array(8).fill("shift"), ...Array(10).fill("lemma"), ...Array(6).fill("drop"), ...Array(4).fill("spurious")];
  const lex = readTbesg().filter((r) => parseInt(r.id.slice(1)) <= 5624 && r.lemma && !/\s|,/.test(r.lemma));
  const used = new Set<string>();
  const plants: Plant[] = [];
  const copy: Record<string, LinkVerse> = JSON.parse(JSON.stringify(f.verses));
  const content = (v: LinkVerse, i: number) => !!v.src[i][2] && !GRAMMAR.has(v.src[i][1]);
  for (const kind of kinds) {
    for (let tries = 0; tries < 500; tries++) {
      const k = pick(keys);
      if (used.has(k)) continue;
      const v = copy[k];
      const st = tokens(target.get(k)!, TLANG);
      const linkedContent = v.l.filter(([i]) => content(v, i));
      if (linkedContent.length < 3) continue;
      const desc = (v2: LinkVerse, i: number) => readable(k, v2)[i];
      if (kind === "swap") {
        const a = pick(linkedContent), b = pick(linkedContent);
        if (a === b || a[0] === b[0] || v.src[a[0]][1] === v.src[b[0]][1]) continue;
        const was = desc(v, a[0]) + " | " + desc(v, b[0]);
        const ia = a[0];
        a[0] = b[0];
        b[0] = ia;
        plants.push({ k, gi: ia + 1, kind, was, now: desc(v, a[0]) + " | " + desc(v, b[0]) });
      } else if (kind === "shift") {
        const a = pick(linkedContent);
        if (a.length !== 3) continue;
        const ti = st.findIndex((t) => t.s === a[1]);
        const n = st[ti + 1];
        if (!n || n.w.length < 3 || v.l.some(([, ...sp]) => sp.includes(n.s))) continue;
        const was = desc(v, a[0]);
        a[1] = n.s;
        a[2] = n.e;
        plants.push({ k, gi: a[0] + 1, kind, was, now: desc(v, a[0]) });
      } else if (kind === "lemma") {
        const a = pick(linkedContent);
        const [, lemma] = v.src[a[0]];
        const first = lemma.normalize("NFD")[0];
        const near = lex.filter((r) => r.lemma.normalize("NFD")[0] === first && r.lemma !== lemma && r.id !== v.src[a[0]][2]);
        if (!near.length) continue;
        const r = pick(near);
        const was = desc(v, a[0]);
        v.src[a[0]] = [v.src[a[0]][0], r.lemma, r.id];
        plants.push({ k, gi: a[0] + 1, kind, was, now: desc(v, a[0]) });
      } else if (kind === "drop") {
        const a = pick(linkedContent);
        const was = desc(v, a[0]);
        v.l = v.l.filter((x) => x !== a);
        plants.push({ k, gi: a[0] + 1, kind, was, now: desc(v, a[0]) });
      } else {
        // a grammar word (article, καί) linked to a content Spanish word that renders something else
        const g = v.src.findIndex(([, lemma], i) => (lemma === "ὁ" || lemma === "καί") && !v.l.some(([j]) => j === i));
        const a = pick(linkedContent);
        if (g < 0 || a.length !== 3) continue;
        const was = desc(v, g);
        v.l.push([g, a[1], a[2]]);
        plants.push({ k, gi: g + 1, kind, was, now: desc(v, g) });
      }
      used.add(k);
      break;
    }
  }
  writeFileSync(keyFile, JSON.stringify(plants, null, 1));
  writeFileSync(path.join(KEYDIR, "planted-verses.json"), JSON.stringify(Object.fromEntries(plants.map((p) => [p.k, copy[p.k]]))));
  saveState({ ...s, plantsAt: new Date().toISOString() });
  console.log(`plant: ${plants.length} plants (${kinds.length} asked) → ${keyFile}`);
}

/* ---------------------------------------------------------------- check */

function packetVerse(k: string, v: LinkVerse) {
  return `## ${k}\nGR: ${greek.get(k)}\n${TL}: ${target.get(k)}\n${TL} words: ${fmtToks(target.get(k)!, TLANG)}\n${readable(k, v).join("\n")}\n`;
}

const CHECK_PROMPT = (d: string, what: string) => `# Checking word links: ${BOOK_NAME}, Greek (Brenton's Septuagint) to ${LANG.name}

${what}

Each verse shows the Greek, the ${LANG.name}, the ${LANG.name} words numbered, then one line per Greek word:
  5 πατάξαι (πατάσσω G3960) → hubo@18 herido@19${REUSE ? "   (a Spanish example)" : ""}
= Greek word 5, its lemma (dictionary form) and number, then the ${LANG.name} words linked to it (word@number), or "—" for none.
Ignore the numbers' values (you cannot check them); check the LEMMA and the LINKS.

Report every WRONG link (and only those). ${WRONG}

The linking rules the aligners followed: ${RULES_SHORT}

Work ONLY from the packet. Read EVERY verse and every line; do not skim, do not sample.

Your packet: ${d.replace(/\\/g, "/")}/<BATCH>-packet.txt. Write ${d.replace(/\\/g, "/")}/<BATCH>.tsv, one line per wrong link, tab-separated:
  verse<TAB>greek#<TAB>kind<TAB>what is wrong<TAB>the fix
kind = pair | lemma | missing. "the fix" says what it should be: ${LANG.name} words with their @numbers ("hubo@18 herido@19"),
"none" (should be unlinked), or the right lemma. Several problems in one verse: several lines.
After the last verse write: #DONE <number of verses read>
`;

function check() {
  const d = sub("check");
  const plantedFile = path.join(KEYDIR, "planted-verses.json");
  if (!existsSync(plantedFile)) throw new Error("plant first");
  const planted: Record<string, LinkVerse> = JSON.parse(readFileSync(plantedFile, "utf8"));
  const f = loadLinks();
  const ids = Array.from({ length: 12 }, (_, i) => `C${String(i + 1).padStart(2, "0")}`);
  if (!existsSync(path.join(d, "C01-packet.txt"))) {
    const per = Math.ceil(keys.length / ids.length);
    ids.forEach((id, i) => {
      const ks = keys.slice(i * per, (i + 1) * per);
      writeFileSync(path.join(d, `${id}-packet.txt`), `# Batch ${id}: ${ks.length} verses\n\n${ks.map((k) => packetVerse(k, planted[k] ?? f.verses[k])).join("\n")}`);
    });
    writeFileSync(path.join(d, "PROMPT.md"), CHECK_PROMPT(d, "You are a checker. Another model aligned these words; you did not."));
    return console.log(`check: ${ids.length} packets written in ${d}; run the checkers, then rerun this stage`);
  }
  // score
  const plants: Plant[] = JSON.parse(readFileSync(path.join(KEYDIR, "plants.json"), "utf8"));
  const found: { k: string; gi: number; kind: string; what: string; fix: string; batch: string }[] = [];
  for (const id of ids) {
    const p = path.join(d, `${id}.tsv`);
    if (!existsSync(p)) return console.log(`check: waiting for ${id}.tsv`);
    const txt = readFileSync(p, "utf8");
    if (!/#DONE/.test(txt)) console.log(`  ${id}: no #DONE line`);
    for (const line of txt.split(/\r?\n/)) {
      const c = line.split("\t");
      if (c.length < 3 || line.startsWith("#")) continue;
      found.push({ k: c[0].trim().replace(/^1ma\s+/i, ""), gi: Number(c[1]), kind: c[2]?.trim(), what: c[3] ?? "", fix: c[4] ?? "", batch: id });
    }
  }
  const caught = plants.filter((p) => found.some((x) => x.k === p.k && (x.gi === p.gi || plantTouches(p, x.gi))));
  const missed = plants.filter((p) => !caught.includes(p));
  const isPlant = (x: { k: string; gi: number }) => plants.some((p) => p.k === x.k && (p.gi === x.gi || plantTouches(p, x.gi)));
  const real = found.filter((x) => !isPlant(x));
  // the machine sweep (written on the real links, never the planted copy), for the ruler too; a place a checker
  // already flagged is not repeated
  const sw = path.join(d, "SWEEP.tsv");
  if (existsSync(sw))
    for (const line of readFileSync(sw, "utf8").split(/\r?\n/)) {
      const c = line.split("\t");
      if (c.length < 5 || real.some((x) => x.k === c[0] && x.gi === Number(c[1]))) continue;
      real.push({ k: c[0], gi: Number(c[1]), kind: c[2], what: c[3], fix: c[4], batch: "sweep" });
    }
  writeFileSync(path.join(d, "candidates.tsv"), real.map((x) => `${x.k}\t${x.gi}\t${x.kind}\t${x.what}\t${x.fix}\t${x.batch}`).join("\n") + "\n");
  writeFileSync(path.join(KEYDIR, "score.json"), JSON.stringify({ caught: caught.length, of: plants.length, missed }, null, 1));
  saveState({ ...state(), plants: { caught: caught.length, of: plants.length } });
  console.log(`check: plants caught ${caught.length}/${plants.length} (${((caught.length / plants.length) * 100).toFixed(1)}%); missed: ${missed.map((p) => `${p.k}#${p.gi} ${p.kind}`).join(", ") || "none"}`);
  console.log(`  ${real.length} real findings → check/candidates.tsv (for the ruler)`);
  writeRulePacket(d, real);
}

/**
 * The ruler's packet: each finding with its verse as it really is (no plants), and RULE-PROMPT.md. The ruler (Claude
 * Opus, fresh) writes RULINGS.tsv in the shape apply() reads.
 */
function writeRulePacket(d: string, items: { k: string; gi: number; kind: string; what: string; fix: string }[]) {
  const f = loadLinks();
  const byVerse = new Map<string, typeof items>();
  for (const x of items) byVerse.set(x.k, [...(byVerse.get(x.k) ?? []), x]);
  const body = [...byVerse.keys()]
    .filter((k) => f.verses[k])
    .sort(verseOrder)
    .map((k) => `${packetVerse(k, f.verses[k])}FINDINGS:\n${byVerse.get(k)!.map((x) => `- word ${x.gi} [${x.kind}] ${x.what} | proposed: ${x.fix}`).join("\n")}\n`);
  writeFileSync(path.join(d, "RULE-packet.txt"), `# ${items.length} findings in ${byVerse.size} verses\n\n${body.join("\n")}`);
  writeFileSync(
    path.join(d, "RULE-PROMPT.md"),
    `# Ruling on word-link findings: ${BOOK_NAME}, Greek (Brenton's Septuagint) to ${LANG.name}

Reviewers flagged possible wrong links. You rule on each, yes (it is wrong and should be changed) or no, from the Greek and
${LANG.name} only. Packet: ${d.replace(/\\/g, "/")}/RULE-packet.txt. Each verse shows the Greek, the ${LANG.name}, the ${LANG.name} words
numbered, then one line per Greek word: "5 πατάξαι (πατάσσω G3960) → hubo@18 herido@19" (Greek word 5, lemma, number,
the linked ${LANG.name} words with their numbers${REUSE ? "; a Spanish example" : ""}), then FINDINGS.

${WRONG}

Linking rules: ${RULES_SHORT}

Write ${d.replace(/\\/g, "/")}/RULINGS.tsv, one line per finding, tab-separated:
  verse<TAB>greek#<TAB>yes|no<TAB>action<TAB>reason (short)
action (for yes): "link 18 19" (the Greek word's ${LANG.name} words become exactly these numbers), "none" (no link), or
"lemma λέξις" (the right dictionary form, polytonic). Several actions for one word: separate with " ; ". When a fix
for one word needs another word changed too (a swapped pair), write a line for each word. For "no", action "-".
Rule "no" when the finding is only a grammar-word choice the rules allow either way, or the reviewer is wrong.
Do not edit any other file. No git. End the file with "#DONE <n>".
`,
  );
}
/**
 * After a failed final sample (the frozen bar): every verse read again by new checkers (no plants this time; the plants
 * measured the first pass), with the kinds of wrong link the sample found named in the prompt. Rerun to collect.
 */
function pass2(round: string) {
  const d = sub(round);
  const f = loadLinks();
  const ids = Array.from({ length: 12 }, (_, i) => `P${String(i + 1).padStart(2, "0")}`);
  if (!existsSync(path.join(d, "P01-packet.txt"))) {
    const per = Math.ceil(keys.length / ids.length);
    ids.forEach((id, i) => {
      const ks = keys.slice(i * per, (i + 1) * per);
      writeFileSync(path.join(d, `${id}-packet.txt`), `# Batch ${id}: ${ks.length} verses\n\n${ks.map((k) => packetVerse(k, f.verses[k])).join("\n")}`);
    });
    // for a language after the pilot, the kinds its failed sample found are written by the coordinator (pass2-notes.md)
    const notes = path.join(DIR, "pass2-notes.md");
    if (REUSE && !existsSync(notes)) throw new Error(`write ${notes} first: the kinds of wrong link the failed sample found`);
    const seen = REUSE
      ? `You are a checker on a second full pass: an earlier check and its fixes were followed by a random sample that still
found too many wrong links. The kinds it found, which you must look for in EVERY verse:
${readFileSync(notes, "utf8").trim()}
- And every other kind of wrong link and wrong lemma below.`
      : `You are a checker on a second full pass: an earlier check and its fixes were followed by a random sample that still
found too many wrong links. The kinds it found, which you must look for in EVERY verse:
- Spanish "á" that only marks a direct object (the "personal a": "mató á Darío", "tomaron á la ciudad") linked to a Greek
  article or noun: it renders nothing in the Greek, so it should be unlinked. (Not the same as "á" that renders a Greek
  dative or a preposition like εἰς / πρός: those stay.)
- Spanish pronouns added for sense ("los", "le", "les" as objects the Greek doesn't have) grouped with a Greek verb.
- "que" of a Spanish comparison ("más alta que") linked to the wrong Greek word; "Que" that continues the sentence
  from the verse before linked to a Greek conjunction it does not render.
- Content words left unlinked when the Spanish clearly renders them (a participle in a two-word Greek verb, οἱ υἱοί
  rendered by "los de ...").
- And every other kind of wrong link and wrong lemma below.`;
    writeFileSync(path.join(d, "PROMPT.md"), CHECK_PROMPT(d, seen).replace(/<BATCH>-packet/g, "<BATCH>-packet"));
    return console.log(`${round}: ${ids.length} packets written in ${d}; run the checkers, then rerun this stage`);
  }
  const found: { k: string; gi: number; kind: string; what: string; fix: string }[] = [];
  for (const id of ids) {
    const p = path.join(d, `${id}.tsv`);
    if (!existsSync(p)) return console.log(`${round}: waiting for ${id}.tsv`);
    for (const line of readFileSync(p, "utf8").split(/\r?\n/)) {
      const c = line.split("\t");
      if (c.length < 3 || line.startsWith("#")) continue;
      found.push({ k: c[0].trim().replace(/^1ma\s+/i, ""), gi: Number(c[1]), kind: c[2]?.trim(), what: c[3] ?? "", fix: c[4] ?? "" });
    }
  }
  // the coordinator's machine sweep (SWEEP.tsv: every "á" linked to an accusative-looking word), for the ruler too;
  // a place a checker already flagged is not repeated
  const sweep = path.join(d, "SWEEP.tsv");
  if (existsSync(sweep))
    for (const line of readFileSync(sweep, "utf8").split(/\r?\n/)) {
      const c = line.split("\t");
      if (c.length < 5 || found.some((x) => x.k === c[0] && x.gi === Number(c[1]))) continue;
      found.push({ k: c[0], gi: Number(c[1]), kind: c[2], what: c[3], fix: c[4] });
    }
  writeFileSync(path.join(d, "candidates.tsv"), found.map((x) => `${x.k}\t${x.gi}\t${x.kind}\t${x.what}\t${x.fix}`).join("\n") + "\n");
  writeRulePacket(d, found);
  console.log(`${round}: ${found.length} findings → ${round}/RULE-packet.txt`);
}

/** A swap plant touches two Greek words: either line counts as caught. */
function plantTouches(p: Plant, gi: number) {
  if (p.kind !== "swap") return false;
  const m = /\|\s*(\d+) /.exec(p.was);
  return !!m && Number(m[1]) === gi;
}

/* ---------------------------------------------------------------- apply rulings */

/**
 * RULINGS.tsv (the ruler's file): verse<TAB>greek#<TAB>yes|no<TAB>action<TAB>reason. Actions:
 *   link 18 19      the Greek word links to these Spanish words (replacing its links)
 *   none            the Greek word has no link
 *   lemma λέξις     the lemma (its number is looked up again)
 */
function apply(of: string) {
  const d = sub(of);
  const f = loadLinks();
  const lookup = makeLookup();
  const minted = readMinted();
  const p = path.join(d, "RULINGS.tsv");
  if (!existsSync(p)) throw new Error(`no ${of}/RULINGS.tsv`);
  const log: string[] = [];
  const shared: { k: string; gi: number; lemma: string; id: string }[] = [];
  let n = 0;
  for (const line of readFileSync(p, "utf8").split(/\r?\n/)) {
    const c = line.split("\t").map((x) => x.trim());
    if (c.length < 4 || c[2].toLowerCase() !== "yes") continue;
    const k = c[0].replace(/^1ma\s+/i, "");
    const gi = Number(c[1]) - 1;
    const v = f.verses[k];
    if (!v || !v.src[gi]) {
      log.push(`skip (no such word): ${line}`);
      continue;
    }
    const before = readable(k, v)[gi];
    const st = tokens(target.get(k)!, TLANG);
    for (const act of c[3].split(/\s*;\s*/)) {
      const m = /^(link|none|lemma)\s*(.*)$/i.exec(act);
      if (!m) {
        log.push(`skip (action?): ${line}`);
        continue;
      }
      if (m[1].toLowerCase() === "lemma") {
        const lemma = m[2].trim().normalize("NFC");
        v.src[gi][1] = lemma;
        v.src[gi][2] = resolveId(lookup(lemma), minted.get(lemma));
        // one Greek analysis per book: the same word in every language's link file gets the same lemma and number
        shared.push({ k, gi, lemma, id: v.src[gi][2] });
      } else {
        v.l = v.l.filter(([i]) => i !== gi);
        if (m[1].toLowerCase() === "link") {
          const ns = m[2].split(/[\s,]+/).filter(Boolean).map(Number);
          if (ns.some((x) => !st[x - 1])) {
            log.push(`skip (Spanish # out of range): ${line}`);
            continue;
          }
          v.l.push([gi, ...[...new Set(ns)].sort((a, b) => a - b).flatMap((x) => [st[x - 1].s, st[x - 1].e])]);
          v.l.sort((a, b) => a[0] - b[0]);
        }
      }
    }
    n++;
    log.push(`${k}\t${gi + 1}\t${before}\t=>\t${readable(k, v)[gi]}\t${c[4] ?? ""}`);
  }
  writeFileSync(DATA, serialize(f));
  for (const other of otherLinkFiles()) {
    const g: LinkFile = JSON.parse(readFileSync(other, "utf8"));
    let changed = 0;
    for (const x of shared) {
      const ov = g.verses[x.k];
      if (!ov?.src[x.gi] || ov.sh !== f.verses[x.k].sh || (ov.src[x.gi][1] === x.lemma && ov.src[x.gi][2] === x.id)) continue;
      log.push(`shared lemma → ${path.relative(ROOT_REL, other)}\t${x.k}\t${x.gi + 1}\t${ov.src[x.gi][1]} ${ov.src[x.gi][2]}\t=>\t${x.lemma} ${x.id}`);
      ov.src[x.gi] = [ov.src[x.gi][0], x.lemma, x.id];
      changed++;
    }
    if (changed) writeFileSync(other, serialize(g));
  }
  writeFileSync(path.join(d, "applied.tsv"), log.join("\n") + "\n");
  console.log(`apply ${of}: ${n} rulings applied (${of}/applied.tsv)`);
}

/* ---------------------------------------------------------------- final sample */

function final(round: string) {
  const s = state();
  if (!s.bar) throw new Error("no bar");
  const d = sub(round);
  const f = loadLinks();
  const pf = path.join(d, "F01-packet.txt");
  if (!existsSync(pf)) {
    const rnd = mulberry(hashNum(`${VERSION}|${BOOK}|${round}`));
    const pool = [...keys];
    const pickd: string[] = [];
    while (pickd.length < s.bar.finalN) pickd.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
    pickd.sort(verseOrder);
    writeFileSync(path.join(d, "sample.json"), JSON.stringify(pickd));
    writeFileSync(pf, `# Final sample: ${pickd.length} verses\n\n${pickd.map((k) => packetVerse(k, f.verses[k])).join("\n")}`);
    writeFileSync(path.join(d, "PROMPT.md"), CHECK_PROMPT(d, "You are the final reviewer: a random sample of verses, read after the full check and its fixes. Be thorough and strict, but report only links that are wrong under the definition below.").replace(/<BATCH>/g, "F01"));
    return console.log(`final: ${pickd.length} verses → ${pf}`);
  }
  const rp = path.join(d, "RULINGS.tsv");
  const ff = path.join(d, "F01.tsv");
  if (existsSync(ff) && !existsSync(path.join(d, "RULE-packet.txt"))) {
    const items = readFileSync(ff, "utf8")
      .split(/\r?\n/)
      .map((l) => l.split("\t"))
      .filter((c) => c.length >= 3 && !c[0].startsWith("#"))
      .map((c) => ({ k: c[0].trim().replace(/^1ma\s+/i, ""), gi: Number(c[1]), kind: c[2]?.trim(), what: c[3] ?? "", fix: c[4] ?? "" }));
    writeRulePacket(d, items);
    return console.log(`${round}: ${items.length} findings → ${round}/RULE-packet.txt for a fresh ruler`);
  }
  if (!existsSync(rp)) return console.log(`final: waiting for ${round}/F01.tsv and ${round}/RULINGS.tsv`);
  const flagged = readFileSync(path.join(d, "F01.tsv"), "utf8").split(/\r?\n/).filter((l) => l.split("\t").length >= 3 && !l.startsWith("#"));
  const asked = new Set(flagged.map((l) => `${l.split("\t")[0].trim()}|${Number(l.split("\t")[1])}`));
  // a confirmed finding counts once: the ruler's extra lines for a second word a fix touches are not findings
  const yes = readFileSync(rp, "utf8")
    .split(/\r?\n/)
    .map((l) => l.split("\t"))
    .filter((c) => c[2]?.trim().toLowerCase() === "yes" && asked.has(`${c[0].trim()}|${Number(c[1])}`));
  const pass = yes.length <= s.bar.finalMaxWrong;
  console.log(`${round}: ${flagged.length} flagged, ${yes.length} confirmed wrong in ${s.bar.finalN} verses: ${pass ? "PASS" : "FAIL"} (bar: at most ${s.bar.finalMaxWrong})`);
  const rounds = (s.rounds ?? []).filter((r) => r.round !== round);
  // (when the ruling was made: the ruler's file's time, not this re-score's)
  rounds.push({ round, flagged: flagged.length, wrong: yes.length, n: s.bar.finalN, pass, at: statSync(rp).mtime.toISOString() });
  saveState({ ...s, rounds });
  writeCheck();
}

/* ---------------------------------------------------------------- mint */

/**
 * lemmas/MINT.tsv (the lemma ruler's file): lemma<TAB>transliteration<TAB>short English note<TAB>Hebrew number (names).
 * Each lemma not yet in data/lexicon/greek-va.json gets the next VA-G id; ids already given never change.
 */
function mint() {
  const f = path.join(DIR, "lemmas", "MINT.tsv");
  const out = rel("data", "lexicon", "greek-va.json");
  const va: Record<string, { lemma: string; translit?: string; def: string; hebrew?: string }> = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : {};
  const have = new Set(Object.values(va).map((e) => e.lemma));
  let next = Math.max(0, ...Object.keys(va).map((k) => Number(k.slice(4)))) + 1;
  const lookup = makeLookup();
  let added = 0;
  for (const line of readFileSync(f, "utf8").split(/\r?\n/)) {
    const [lemma, translit, def, hebrew] = line.split("\t").map((x) => x?.trim());
    if (!lemma || lemma.startsWith("#") || !def) continue;
    const l = lemma.normalize("NFC");
    if (have.has(l)) continue;
    const lk = lookup(l);
    if (lk.id && (lk.how === "strongs" || lk.how === "step")) {
      console.log(`  mint: ${l} already has ${lk.id}; not minted`);
      continue;
    }
    va[`VA-G${String(next++).padStart(4, "0")}`] = { lemma: l, translit, def, ...(hebrew && /^H\d+$/.test(hebrew) ? { hebrew } : {}) };
    have.add(l);
    added++;
  }
  writeFileSync(out, `{\n${Object.keys(va).map((k) => `${JSON.stringify(k)}:${JSON.stringify(va[k])}`).join(",\n")}\n}\n`);
  console.log(`mint: ${added} new ids (${Object.keys(va).length} in all) → data/lexicon/greek-va.json`);
}

/* ---------------------------------------------------------------- build */

/**
 * data/wordlinks/<version>/<book>.json → data/strongs/<version>/<book>.json (the reader's tags) and
 * data/strongs/<version>/<book>.links.json (per verse: the source words, and which of them stand behind each tag),
 * and data/lexicon/greek-extended.json: the STEP entries this book uses that Strong's lacks, plus our minted ones.
 */
function build() {
  if (!REUSE) buildGreek();
  writeCheck();
  const f = loadLinks();
  const tagsOut: string[] = [];
  const pubOut: string[] = [];
  const used = new Set<string>();
  let stale = 0;
  for (const k of Object.keys(f.verses).sort(verseOrder)) {
    const v = f.verses[k];
    const text = target.get(k);
    if (!text) continue;
    if (hash8(text) !== v.h) {
      stale++;
      continue; // the Spanish changed since it was aligned: its links are left out until re-aligned
    }
    for (const t of v.src) if (t[2]) used.add(t[2]);
    const { tags, src } = verseTags(text, TLANG, v);
    if (!tags.length) continue;
    tagsOut.push(`${JSON.stringify(k)}:${JSON.stringify(tags)}`);
    pubOut.push(`${JSON.stringify(k)}:${JSON.stringify({ g: v.src, t: src })}`);
  }
  mkdirSync(rel("data", "strongs", VERSION), { recursive: true });
  writeFileSync(rel("data", "strongs", VERSION, `${BOOK}.json`), `{\n${tagsOut.join(",\n")}\n}\n`);
  writeFileSync(rel("data", "strongs", VERSION, `${BOOK}.links.json`), `{\n${pubOut.join(",\n")}\n}\n`);
  // the extended lexicon: every STEP / VA id used by any link file
  const strongs: Record<string, unknown> = JSON.parse(readFileSync(rel("data", "lexicon", "strongs.json"), "utf8"));
  const extFile = rel("data", "lexicon", "greek-extended.json");
  // rebuilt from every link file's ids, so an id no longer used drops out
  const ext: Record<string, object> = {};
  const linkRoot = rel("data", "wordlinks");
  for (const v of readdirSync(linkRoot))
    for (const b of readdirSync(path.join(linkRoot, v)).filter((x) => !x.endsWith(".check.json")))
      for (const lv of Object.values((JSON.parse(readFileSync(path.join(linkRoot, v, b), "utf8")) as LinkFile).verses)) for (const t of lv.src) if (t[2]) used.add(t[2]);
  const step = new Map<string, LexRow[]>();
  for (const r of readTbesg()) step.set(r.id, [...(step.get(r.id) ?? []), r]);
  const va: Record<string, { lemma: string; translit?: string; def: string; hebrew?: string }> = existsSync(rel("data", "lexicon", "greek-va.json"))
    ? JSON.parse(readFileSync(rel("data", "lexicon", "greek-va.json"), "utf8"))
    : {};
  const missing: string[] = [];
  for (const id of used) {
    if (!ID_RE.test(id)) missing.push(`${id} (bad id)`);
    else if (strongs[id]) continue;
    else if (id.startsWith("VA-")) {
      if (!va[id]) missing.push(id);
      else ext[id] = { lemma: va[id].lemma, translit: va[id].translit, def: va[id].def, src: "VA", ...(va[id].hebrew ? { deriv: `the Greek form of a Hebrew name (${va[id].hebrew})` } : {}) };
    } else {
      const rows = step.get(id);
      if (!rows?.length) missing.push(id);
      else {
        // STEP splits some numbers into senses (G6202G "Akra", G6202H "tip"); we keep one number per word, so when
        // the senses differ the entry says so and gives each sense's gloss and definition, not one sense's text
        const senses = rows.filter((x, i) => rows.findIndex((y) => y.gloss === x.gloss && y.def === x.def) === i);
        const r = senses[0];
        ext[id] =
          senses.length === 1
            ? { lemma: r.lemma, translit: r.translit, gloss: r.gloss, def: r.def, src: r.src }
            : {
                lemma: r.lemma,
                translit: r.translit,
                gloss: senses.map((x) => x.gloss).filter((g, i, a) => g && a.indexOf(g) === i).join("; "),
                def: `STEPBible gives this number ${senses.length} senses (one number here for all): ${senses.map((x, i) => `(${i + 1}) ${x.gloss}: ${x.def}`).join(" ")}`,
                src: senses.every((x) => x.src === r.src) ? r.src : "STEP",
              };
      }
    }
  }
  const order = (a: string, b: string) => (a.startsWith("VA-") ? 1 : 0) - (b.startsWith("VA-") ? 1 : 0) || parseInt(a.replace(/\D/g, "")) - parseInt(b.replace(/\D/g, ""));
  writeFileSync(extFile, `{\n${Object.keys(ext).sort(order).map((k) => `${JSON.stringify(k)}:${JSON.stringify(ext[k])}`).join(",\n")}\n}\n`);
  console.log(`build: ${tagsOut.length} verses tagged → data/strongs/${VERSION}/${BOOK}.json; ${Object.keys(ext).length} extended lexicon entries; stale verses ${stale}`);
  if (missing.length) console.log(`  ids with no lexicon entry: ${missing.join(" ")}`);
}

/**
 * The machine sweep (Dec 30, after the French samples): places a script can list for the rulers, not findings by a
 * reviewer. (1) καί linked to a word that is not an "and"; (2) καί links in crossed order; (3) an "and" left unlinked
 * in a verse where a καί is unlinked too; (4) a negation word left unlinked in a verse whose Greek negative is linked.
 * Writes <round>/SWEEP.tsv; check and pass2 add its items (once per place) to the rulers' packet.
 */
const AND: Record<string, RegExp> = {
  es: /^(y|e|también|ni|mas|pero|aun|así|que)$/i,
  fr: /^(et|aussi|même|ni|mais|puis|alors|or|encore|ainsi|également|que|qu|tant|soit)$/i,
  de: /^(und|auch|sowohl|noch|aber|sondern|dann|da|so|denn|weder|als|wie|selbst|ja)$/i,
  it: /^(e|ed|anche|ancora|né|nè|ma|poi|allora|così|pure|sì|che|ch|eziandio|parimente|or|ora|o|od|altresì)$/i,
  ru: /^(и|а|также|тоже|ни|но|же|ещё|еще|даже|да|потом|тогда|так)$/i,
};
const AND_WORD: Record<string, RegExp> = { es: /^(y|e)$/i, fr: /^et$/i, de: /^und$/i, it: /^(e|ed)$/i, ru: /^и$/i };
const NEG: Record<string, RegExp> = {
  es: /^(no|ni|nada|nadie|ninguno|ninguna|nunca|jamás)$/i,
  fr: /^(ne|n|pas|point|ni|aucun|aucune|personne|rien|jamais|nul|nulle)$/i,
  de: /^(nicht|kein|keine|keinen|keinem|keiner|keines|nie|niemals|niemand|nichts|weder|noch)$/i,
  it: /^(non|né|nessuno|nessuna|niuno|niuna|mai|niente|nulla|alcuno)$/i,
  ru: /^(не|ни|нет|никто|ничто|ничего|никогда|никакой|никакого)$/i,
};
const NEG_LEMMAS = new Set(["οὐ", "μή", "οὐδείς", "μηδείς", "οὐδέ", "μηδέ", "οὔτε", "μήτε", "οὐκέτι", "μηκέτι", "οὐδέποτε"]);
function sweep(round: string) {
  const d = sub(round);
  const f = loadLinks();
  const rows: string[] = [];
  for (const k of keys) {
    const v = f.verses[k];
    const t = target.get(k)!;
    const toks = tokens(t, TLANG);
    const covered = new Set<number>();
    for (const [, ...sp] of v.l) for (let j = 0; j + 1 < sp.length; j += 2) toks.forEach((x, n) => x.s >= sp[j] && x.e <= sp[j + 1] && covered.add(n));
    const kai = v.l.filter((l) => v.src[l[0]][1] === "καί");
    for (const l of kai) {
      const words: string[] = [];
      for (let j = 1; j + 1 < l.length; j += 2) words.push(t.slice(l[j], l[j + 1]));
      // (a number written as one word renders καί inside it: German "hundertundfünfzig", Russian "сто пятьдесят")
      if (words.some((w) => !AND[TLANG].test(w) && !/(hundert|tausend|zig|ßig|und[a-zäöü]+)$/i.test(w))) rows.push(`${k}\t${l[0] + 1}\tpair\tmachine sweep: καί linked to "${words.join(" ")}", not a word for "and"\tcheck: none, or the right "and"`);
    }
    for (let a = 0; a + 1 < kai.length; a++) if (kai[a][1] > kai[a + 1][1]) rows.push(`${k}\t${kai[a][0] + 1}\tpair\tmachine sweep: καί ${kai[a][0] + 1} and καί ${kai[a + 1][0] + 1} are linked to their "and"s in crossed order\tcheck which "and" renders which`);
    const freeKai = v.src.map((s, i) => (s[1] === "καί" && !v.l.some((l) => l[0] === i) ? i : -1)).filter((i) => i >= 0);
    const freeAnd = toks.map((x, n) => (AND_WORD[TLANG].test(x.w) && !covered.has(n) ? n : -1)).filter((n) => n >= 0);
    if (freeKai.length && freeAnd.length) rows.push(`${k}\t${freeKai[0] + 1}\tmissing\tmachine sweep: ${freeKai.length} καί unlinked and ${freeAnd.length} "${toks[freeAnd[0]].w}" unlinked (${freeAnd.map((n) => `@${n + 1}`).join(" ")}) in this verse\tcheck whether an unlinked "and" renders an unlinked καί`);
    const negs = v.l.filter((l) => NEG_LEMMAS.has(v.src[l[0]][1]));
    const freeNeg = toks.map((x, n) => (NEG[TLANG].test(x.w) && !covered.has(n) ? n : -1)).filter((n) => n >= 0);
    if (negs.length && freeNeg.length) rows.push(`${k}\t${negs[0][0] + 1}\tmissing\tmachine sweep: negation word(s) ${freeNeg.map((n) => `${toks[n].w}@${n + 1}`).join(" ")} unlinked while the Greek negative is linked\tcheck whether they belong with the Greek negative`);
  }
  writeFileSync(path.join(d, "SWEEP.tsv"), rows.join("\n") + (rows.length ? "\n" : ""));
  console.log(`sweep ${round}: ${rows.length} items → ${round}/SWEEP.tsv`);
}

/** The other languages' link files of this book (same Greek source): they share one Greek analysis. */
function otherLinkFiles(): string[] {
  const root = rel("data", "wordlinks");
  return readdirSync(root)
    .filter((v) => v !== VERSION)
    .map((v) => path.join(root, v, `${BOOK}.json`))
    .filter((f) => existsSync(f));
}

/**
 * The Greek column's own numbers for this book, from the shared Greek analysis (the pilot's link file): every Greek
 * word as [as printed, number] (data/strongs/greek/<book>.json, the shape of the Greek New Testament's tags) and the
 * card's per-verse source words (<book>.links.json: each tag is its own word). Lemmas are AI-given and AI-checked, as
 * on the translations' cards (lib/strongs.ts AI_SOURCE).
 */
function buildGreek() {
  const base = baseLinks();
  const tagsOut: string[] = [];
  const pubOut: string[] = [];
  let stale = 0;
  for (const k of Object.keys(base.verses).sort(verseOrder)) {
    const v = base.verses[k];
    const g = greek.get(k);
    if (!g || hash8(g) !== v.sh) {
      stale++;
      continue;
    }
    const tags: [string, string][] = [];
    const t: number[][] = [];
    v.src.forEach(([w, , id], i) => {
      if (!id) return;
      tags.push([w, id]);
      t.push([i]);
    });
    if (!tags.length) continue;
    tagsOut.push(`${JSON.stringify(k)}:${JSON.stringify(tags)}`);
    pubOut.push(`${JSON.stringify(k)}:${JSON.stringify({ g: v.src, t })}`);
  }
  mkdirSync(rel("data", "strongs", SOURCE), { recursive: true });
  writeFileSync(rel("data", "strongs", SOURCE, `${BOOK}.json`), `{\n${tagsOut.join(",\n")}\n}\n`);
  writeFileSync(rel("data", "strongs", SOURCE, `${BOOK}.links.json`), `{\n${pubOut.join(",\n")}\n}\n`);
  console.log(`build greek: ${tagsOut.length} verses tagged → data/strongs/${SOURCE}/${BOOK}.json; stale verses ${stale}`);
}

/** Counts for the record: Greek words linked, target words that carry a link, numbers by kind. */
function stats() {
  const f = loadLinks();
  let gw = 0, gl = 0, tw = 0, tl = 0;
  const ids = new Set<string>();
  for (const [k, v] of Object.entries(f.verses)) {
    gw += v.src.length;
    gl += new Set(v.l.map(([i]) => i)).size;
    for (const s of v.src) if (s[2]) ids.add(s[2]);
    const toks = tokens(target.get(k)!, TLANG);
    tw += toks.length;
    const cov = new Set<number>();
    for (const [, ...sp] of v.l) for (let j = 0; j + 1 < sp.length; j += 2) toks.forEach((t, x) => t.s >= sp[j] && t.e <= sp[j + 1] && cov.add(x));
    tl += cov.size;
  }
  const kind = (id: string) => (id.startsWith("VA-") ? "ours" : Number(id.slice(1)) > 5624 ? "STEP" : "Strong's");
  const by = [...ids].reduce<Record<string, number>>((a, id) => ((a[kind(id)] = (a[kind(id)] ?? 0) + 1), a), {});
  console.log(`${VERSION} ${BOOK}: ${Object.keys(f.verses).length} verses; Greek words ${gw}, linked ${gl} (${((gl / gw) * 100).toFixed(1)}%); ${LANG.name} words ${tw}, carrying a link ${tl} (${((tl / tw) * 100).toFixed(1)}%); numbers ${ids.size} (${Object.entries(by).map(([k, n]) => `${k} ${n}`).join(", ")})`);
}

/* ---------------------------------------------------------------- status */

/** Words whose number is empty (a lemma changed by a ruling): look them up again, minted ids included. */
function relookup() {
  const f = loadLinks();
  const lookup = makeLookup();
  const minted = readMinted();
  let fixed = 0;
  const left: string[] = [];
  for (const [k, v] of Object.entries(f.verses))
    v.src.forEach((s, i) => {
      if (s[2]) return;
      s[2] = resolveId(lookup(s[1]), minted.get(s[1]));
      if (s[2]) fixed++;
      else left.push(`${k}#${i + 1} ${s[1]}`);
    });
  writeFileSync(DATA, serialize(f));
  console.log(`relookup: ${fixed} numbered; still none: ${left.join(", ") || "none"}`);
}

function status() {
  const s = state();
  console.log(`${VERSION} ${BOOK}: ${keys.length} verses; links ${existsSync(DATA) ? "yes" : "no"}; bar ${s.bar ? s.bar.frozenAt : "not frozen"}; plants ${s.plantsAt ?? "none"}`);
}

const STAGES: Record<string, () => void> = {
  align,
  ingest,
  bar,
  plant,
  check,
  apply: () => apply(arg("--of", "check")),
  final: () => final(arg("--round", "final")),
  build,
  mint,
  relookup,
  greek: buildGreek,
  sweep: () => sweep(arg("--of", "check")),
  stats,
  pass2: () => pass2(arg("--round", "pass2")),
  status,
};
if (!STAGES[stage]) throw new Error(`stage? ${Object.keys(STAGES).join(" ")}`);
STAGES[stage]();
