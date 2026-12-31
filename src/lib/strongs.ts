"use client";
/**
 * Strong's numbers: which Hebrew / Greek word each translated word stands for (public/strongs, built by
 * scripts/build-strongs.ts), and the Strong's dictionary entries (public/lexicon).
 */

/**
 * Versions whose Strong's numbers we show (KJV+ numbers, Words-mode links, the word card's renderings).
 * WEB and ASV were hidden on Dec 28 (eBible's machine alignment put "God" = H8064, heaven, in WEB Gen 1:1) and came
 * back the same day only after scripts/realign-strongs.ts re-tagged them (and BBE) from the KJV's hand tagging and
 * scripts/test-strongs-key.mts measured them at 95%+ on an answer key answered by AI (Claude) from the Hebrew/Greek (WEB 97.7%, ASV 98.0%, BBE 97.4% of
 * content words). Every version here must pass that test.
 * Louis Segond 1910 (lsg1910) was hidden the same day (grammar words carried wrong numbers: "je", "mon", "manquerai"
 * = H3068, the LORD, in Ps 23:1; content words 94.8%) and came back once realign-strongs.ts tagged the French text
 * afresh (grammar words never tagged; word habits learned from the whole Bible and through the KJV's hand tagging):
 * 97.7% of 914 tagged content words on a key answered by AI (Claude) from the Hebrew/Greek, of Gen 1, Ps 23, John 1, Rom 8 (99.0% on the held-back half).
 * The Berean Standard Bible (bsb) came the same day from its publisher's own translation tables (public domain;
 * scripts/build-bsb-strongs.ts), so it is tagged by the translators, not machine-matched, and is not in APPROX:
 * 97.4% (1,016 of 1,043 scored words) on its key for the same four chapters as first frozen, before any key entry was
 * changed (that is the figure to quote). After reading the misses, two key entries were removed and three changed where
 * the key had followed the KJV's Greek text, which the BSB does not translate: 97.9% (1,018 of 1,040) on today's tags.
 * The key's non-copied answers were written by an AI helper from the Hebrew/Greek, not reviewed by a person
 * (scripts/test-strongs-key.mts).
 * Diodati (Italian, diodati), the Synodal (Russian, synodal) and the Bíblia Livre (Portuguese, blivre) were added
 * Dec 28 the same way as Louis Segond (realign-strongs.ts: each language's grammar words never tagged; word habits
 * learned from the whole Bible and through the KJV), each measured on its own key of the same four chapters, answered
 * from the Hebrew/Greek by an AI helper (Claude) before any tags existed, not reviewed by a person. Tuned on Gen 1 +
 * John 1 only; Ps 23 + Rom 8 held back:
 *   Diodati 96.7% of 900 tagged content words (held-back half 97.6%; 96.5% on the first, untuned run);
 *   Synodal 96.4% of 898 (held-back 97.2%; 93.7% before tuning: learning stem = first 4 letters, Greek pronoun numbers);
 *   Bíblia Livre 95.6% of 937 (held-back 97.0%; tuned half 95.0%, the closest to the bar). Its key accepts only G3708
 *   for the "see" verbs where the other keys also accept G1492 (two spellings of one verb), so it is the strictest key.
 * Grammar words never carry a number in any of these: test-strongs-key.mts checks with its own word lists (GATE),
 * not the tagger's (Dec 29, after "nè", "чрез", "dele" were found tagged); for Chinese also any word made only of
 * grammar characters (是从, 不了, 就让).
 * The Chinese Union Version (simplified, cuv-s) was added Dec 29 the same way, on words cut by scripts/segment-zh.py
 * (jieba; Chinese has no spaces; about 1,150 Bible names found from the text and the Hebrew/Greek names' numbers are
 * kept whole, but names in one or two verses, or behind a grammar character, can still be cut: of the cut names Fable
 * listed on Dec 29, 28 tags remain, e.g. 舍伯 9, 腓立 6, 犹士 3) with a character-level model beside the word one.
 * Names: each name's number comes from votes over the whole Bible (verses whose names and the KJV's name numbers line up
 * one to one: a full vote for a verse with one name, 0.3 for more), so names that always share their verses (Alpha /
 * Omega, Shadrach / Meshach / Abed-nego) keep their own numbers; where the votes can't settle it (Rizpah / Aiah, Zebah
 * in Judges 8) the name is left untagged. A name's number sits only on a name, and a name carries only a name's number.
 * Measured on its own key of the same four chapters, answered by AI (Claude) from the Hebrew/Greek and frozen before any
 * tags existed: 95.8% of 826 tagged content words, 80.7% of the key's words tagged; tuned half 96.0%, held-back half
 * 95.3% (263 of 276, about +/-2.5 points at that size; one more miss there and it fails). The held-back half was kept
 * out of tuning choices but used as the pass/fail gate through four rounds of fixes (Fable's reviews), so it is a
 * validation figure, not an independent test. The key has almost no names, so names are measured apart: a frozen
 * sample of 200 name places (scripts/zh-name-sample.json), drawn after the round-4 findings (and after the 40% name bar
 * was set for Ruth, which came before any sample existed), then frozen: 95.9% of the 172 tagged right. Apart: the 147
 * answered by an AI helper (Claude, from the verse and its KJV tags only, without the cuv-s tags; that can't be checked
 * after the fact) 97.6% of 123 tagged; the 53 answered automatically (the verse's only name number: the same idea as the
 * tagger's, so not independent) 91.8% of 49, and all 4 misses there are the automatic answer's (Canaan H3667, Joshua and
 * Jerubbaal not counted as names, so it answered Egypt, Israel, Ai, Jerubbaal). First, untuned run 95.0%
 * (held-back 93.8%); spans() lets a Han word sit between Han characters. The traditional edition (cuv-t) is a different
 * text (上帝 for God), so it is not tagged.
 * Drop a version from here, not its files, if its numbers are ever found wrong again.
 */
export const TAGGED = new Set(["kjv", "web", "asv", "bbe", "bsb", "lsg1910", "diodati", "synodal", "blivre", "cuv-s", "rvr1909", "luther1912", "greek", "hebrew"]);
/** Machine-aligned tags: often right, sometimes off by a word. */
export const APPROX = new Set(["web", "asv", "bbe", "lsg1910", "diodati", "synodal", "blivre", "cuv-s"]);

/**
 * AI-made word links (scripts/wordlinks/run.mts, docs/word-numbers-plan.md, Dec 29): a column's version and book → the
 * folder of its links, which is the AI gap filler whose text that column shows (lib/catalog.ts gapFillFor; the reader's
 * column keeps the column's id, "rvr1909"; its verses' data-ver and the card use the filler's, "rvr1909-ai-deut"). Each word of the AI translation is linked to the Greek
 * word it renders (lemma + number) by Claude aligners from the Greek and that language only, then checked to a frozen bar
 * (docs/wordlinks-<version>-1ma.md). Numbers: Strong's where the word has one, STEPBible's extended Greek numbers
 * (G6000+, G20000+) where it has one, our own VA-G ids for the rest. 1 Maccabees in Spanish (pilot), German and Italian (French and Russian held); every
 * language of a book shares one Greek analysis (lemmas + numbers). A language is added here only when it passed.
 */
export const AI_LINKED: Record<string, Record<string, string>> = {
  rvr1909: { "1ma": "rvr1909-ai-deut" },
  // Dec 30: German and Italian passed their own frozen bars (docs/wordlinks-<version>-1ma.md); French failed twice and
  // Russian failed a check added after its pass (a new sample, a stricter reader): both are held
  luther1912: { "1ma": "luther1912-ai-deut" },
  diodati: { "1ma": "diodati-ai-deut" },
};
/**
 * The same links seen from the filler's side: the reader draws a filled book's verses under the filler's own id
 * (data-ver="rvr1909-ai-deut", reader.tsx c.shown), so every lookup below accepts either id.
 */
const AI_FOLDER_BOOKS: Record<string, Set<string>> = {};
for (const books of Object.values(AI_LINKED))
  for (const [book, folder] of Object.entries(books)) (AI_FOLDER_BOOKS[folder] ??= new Set()).add(book);
/** The folder whose tags this column's book uses: an AI-linked filler, else the version itself when TAGGED, else none. */
export function tagFolder(version: string, book: string): string | null {
  const ai = AI_LINKED[version]?.[book];
  if (ai) return ai;
  if (AI_FOLDER_BOOKS[version]?.has(book)) return version;
  if (betaLinked(version, book)) return version;
  return TAGGED.has(version) ? version : null;
}
/**
 * Word numbers on an original-language text outside the Bible (docs/word-numbers-every-tradition-plan.md): work → the
 * version whose own words carry numbers → its books. Beta: AI-built (and AI-checked against a printed dictionary
 * sample), not checked by a fluent reader, so they show only behind the numbers switch, with BETA_NOTE on the card and
 * the tip. Each entry is added only after its text passed its frozen bar (workbench/<text>-word-numbers/passbar.json).
 * Bhagavad Gita chapters 1-12 (chapter 2 Dec 30; chapters 1 and 3-6 Dec 31, their own record in
 * workbench/gita-word-numbers/chapters-1-3-6/; chapters 7-12 Dec 31, workbench/gita-word-numbers/chapters-7-12/; each
 * batch wired by its own RESULTS.json; per-place "here" meanings in gita.here.json, each record's round l): ids VA-SAN,
 * lemmas and meanings from the Digital Corpus of Sanskrit (CC BY 4.0);
 * record: workbench/gita-word-numbers/. The tags file holds only the chapters done (data/strongs/sanskrit/gita.json).
 * Tao Te Ching (Dec 31): one number per Chinese character, its Kangxi Dictionary place (KX1262.060 = page 1262, 6th
 * character), with readings and meanings from Unicode's Unihan (Unicode License V3); nothing AI-written; record:
 * workbench/ttc-word-numbers/ (data/strongs/ttc-zh/ttc.json).
 */
export const BETA_LINKED: Record<string, Record<string, Set<string>>> = {
  // each listed only while its workbench's RESULTS.json (BETA_RECORDS) says readyToShip (the Gita: round k passed,
  // Dec 30); scripts/test-gita-words.mts fails if this list and those flags disagree
  gita: { sanskrit: new Set(["gita"]) },
  // Dec 31: all 81 chapters passed their frozen bar (scan 30/30, plants 6/6; fit 59/60, plants 8/8)
  "tao-te-ching": { "ttc-zh": new Set(["ttc"]) },
  // Dec 31: the Quran's Juz ʿAmma (surahs 78-114) passed its frozen bar (agreement 99.1% / roots 97.9%, plants 19/20,
  // Lane 29/30, per-place 28/30), then round l (every joined meaning and pronoun given per-place meanings; fresh sample
  // 30/30) and round n (after the review's wording fixes: a fresh sample, 29 content words checked on Lane, 29/30);
  // the tags file holds only those surahs (data/strongs/tanzil/quran.json)
  quran: { tanzil: new Set(["quran"]) },
  // Dec 31: the Dhammapada (Pali): first samples failed (4 and 3 wrong); repair round q (two new samples 30/30, pools
  // without the failed words); round r after Fable's NO-GO, then a common-word sample (failed words included) 28/30
  // (bar: 2 wrong); round s fixed what Fable's second review found
  dhammapada: { pli: new Set(["dhp"]) },
};
/**
 * Every beta-numbered text, wired or not: its work → its version, its books, its open record (the workbench whose
 * RESULTS.json readyToShip decides whether BETA_LINKED lists it), and what the card and the tip say (the lang of a
 * number's original word is numLang's).
 */
export const BETA_RECORDS: Record<string, { version: string; books: string[]; record: string; note: string; unit?: string; total?: number }> = {
  // (unit, total: what a chapter is called and how many the book has, so the card can say "in surahs 78–114 (numbered
  // so far)" while only part of a book carries numbers: strongs-marks.ts numberedSoFar)
  gita: { version: "sanskrit", books: ["gita"], record: "workbench/gita-word-numbers", note: "AI-built, beta: not checked by a fluent reader", unit: "chapter", total: 18 },
  "tao-te-ching": {
    version: "ttc-zh",
    books: ["ttc"],
    record: "workbench/ttc-word-numbers",
    unit: "chapter",
    total: 81,
    // (workbench/ttc-word-numbers/FORMAT.md METHOD-CHANGES 2: "sample-checked", as the checks were samples)
    note: "Beta: character numbers and meanings from Unicode’s Unihan, sample-checked by AI, not by a fluent reader",
  },
  // the Quran's Arabic (Tanzil, shown unchanged; the numbers only point at its words): VA-ARA ids, lemmas, roots and
  // meanings all written by AI (no open lemma data could be used: workbench/quran-word-numbers/SOURCES.md)
  quran: { version: "tanzil", books: ["quran"], record: "workbench/quran-word-numbers", note: "AI-built, beta: not checked by a fluent reader", unit: "surah", total: 114 },
  // the Dhammapada's Pali (Mahāsaṅgīti, SuttaCentral, CC0; addressed vagga:verse, verses 1-423 through the book): VA-PLI
  // ids, lemmas and meanings all written by AI (the Digital Pāḷi Dictionary is CC BY-NC-SA: linked from the card only;
  // workbench/dhammapada-word-numbers/SOURCES.md)
  dhammapada: { version: "pli", books: ["dhp"], record: "workbench/dhammapada-word-numbers", note: "AI-built, beta: not checked by a fluent reader", unit: "chapter", total: 26 },
};
/** The beta record of a version (its BETA_RECORDS entry), wired or not. */
export const betaRecord = (version: string) => Object.values(BETA_RECORDS).find((r) => r.version === version) ?? null;
/** Does this work (its reader, its word card) show word numbers at all? The Bible, and the beta texts above. */
export const numsWork = (work: string) => work === "bible" || !!BETA_LINKED[work];
/** Is this version's book a beta-numbered original (BETA_LINKED)? */
export const betaLinked = (version: string, book: string) => Object.values(BETA_LINKED).some((vs) => !!vs[version]?.has(book));
/** Versions that carry beta numbers in some book (the "#" header switch shows on them). */
export const BETA_VERSIONS = new Set(Object.values(BETA_LINKED).flatMap((vs) => Object.keys(vs)));
/** What the card and the tip say under beta numbers. */
export const BETA_NOTE = "AI-built, beta: not checked by a fluent reader";

/**
 * The Greek column's own numbers in a book the AI links cover (data/strongs/greek/1ma.json, built by run.mts from the
 * same Greek analysis): each Greek word's dictionary form and number were given by AI and checked by AI, so the card
 * and the tip say so there too.
 */
export const AI_SOURCE: Record<string, Set<string>> = { greek: new Set(["1ma"]) };
/** Are this column's word links in this book AI-made (and checked)? Then the card and the tip say so. */
export const aiLinked = (version: string, book: string) =>
  !!AI_LINKED[version]?.[book] || !!AI_FOLDER_BOOKS[version]?.has(book) || !!AI_SOURCE[version]?.has(book) || betaLinked(version, book);
/** What the card and the tip say under AI-made links (aiLinked): a translation's links, or the Greek column's numbers. */
export const aiNote = (version: string) =>
  BETA_VERSIONS.has(version) ? (betaRecord(version)?.note ?? BETA_NOTE) : AI_SOURCE[version] ? "AI-given dictionary forms and numbers, AI-checked; no person has checked them yet" : "AI-made, AI-checked word links; no person has checked them yet";

/** [surface words, ...Strong's numbers] in reading order. */
export type Tag = [string, ...string[]];
type BookTags = Record<string, Tag[]>; // "ch:v" → tags

export type LexEntry = {
  lemma?: string;
  translit?: string;
  pron?: string;
  def?: string;
  kjv?: string;
  deriv?: string;
  count?: number;
  verses?: number;
  orig?: number;
  /** Extended entries (data/lexicon/greek-extended.json): a short English gloss, and where the definition comes from:
   *  "AS" Abbott-Smith (1922), "ML" Middle Liddell (1889), "STEP" STEPBible's editors, all via STEPBible.org's TBESG
   *  (CC BY 4.0); "VA" a short note written by AI (Claude) for Verses Across where no dictionary entry was found. */
  gloss?: string;
  src?: "AS" | "ML" | "STEP" | "VA" | "DCS" | "DCSVA" | "UNIHAN";
  /** Beta numbers (BETA_LINKED): the Digital Corpus of Sanskrit's lemma id, when the entry comes from it. */
  dcs?: number;
  /** Beta numbers on the Quran's Arabic (VA-ARA): the lemma's root letters, space-separated ("ر ح م"). */
  root?: string;
};

/** A Kangxi Dictionary place as a word number (the Tao Te Ching's characters): "KX" + Unihan's kKangXi, "KX1262.060". */
export const KX = /^KX(\d{4})\.(\d{2})([01])$/;
/**
 * Where a word's lexicon entry lives: "G3056" → G15, "G20001" → G100, "VA-G0012" → VA-G0, "VA-SAN0012" → VA-SAN0,
 * "KX1262.060" → KX12 (100 Kangxi pages a file) (scripts/build-strongs.ts pack).
 */
export function lexiconShard(num: string): string | null {
  const kx = KX.exec(num);
  if (kx) return `KX${Math.floor(Number(kx[1]) / 100)}`;
  const m = /^([GH]|VA-[A-Z](?:[A-Z]{2})?)(\d+)$/.exec(num);
  return m ? `${m[1]}${Math.floor(Number(m[2]) / 200)}` : null;
}
/** Not one of Strong's own numbers: STEPBible's extended Greek (above G5624), ours (VA-), or a Kangxi place (KX). */
export const extendedNum = (num: string) => num.startsWith("VA-") || KX.test(num) || (num[0] === "G" && Number(num.slice(1)) > 5624);
/** The language of a number's original word (its lang attribute): Hebrew, Sanskrit, Arabic, Pali, Chinese (traditional) or Greek. */
export const numLang = (num: string) =>
  num[0] === "H" ? "he" : num.startsWith("VA-SAN") ? "sa" : num.startsWith("VA-ARA") ? "ar" : num.startsWith("VA-PLI") ? "pi" : KX.test(num) ? "zh-Hant" : "el";

const tagCache = new Map<string, Promise<BookTags | null>>();
export function loadTags(version: string, book: string): Promise<BookTags | null> {
  const folder = tagFolder(version, book);
  if (!folder) return Promise.resolve(null);
  const k = `${folder}/${book}`;
  if (!tagCache.has(k))
    tagCache.set(
      k,
      fetch(`/strongs/${folder}/${book}.json`)
        .then((r) => (r.ok ? (r.json() as Promise<BookTags>) : null))
        // (a text's licence notice may ride in its tags file, as Tanzil's terms ask: data/strongs/tanzil/quran.json "notice")
        .then((t) => {
          if (t && "notice" in t) delete (t as Record<string, unknown>).notice;
          return t;
        })
        .catch(() => null),
    );
  return tagCache.get(k)!;
}

/**
 * Per-place meanings of a beta text (the Gita: data/strongs/sanskrit/gita.here.json, workbench/gita-word-numbers/rounds/
 * l-here-senses): where a word's short meaning has several senses ("even; also"), the one used at this place, written by
 * AI and ruled. "ch:v" -> tag index in the verse -> number -> meaning here.
 */
export type HereSenses = Record<string, Record<string, Record<string, string>>>;
const hereCache = new Map<string, Promise<HereSenses | null>>();
export function loadHere(version: string, book: string): Promise<HereSenses | null> {
  if (!betaLinked(version, book)) return Promise.resolve(null);
  const k = `${version}/${book}`;
  if (!hereCache.has(k))
    hereCache.set(
      k,
      fetch(`/strongs/${version}/${book}.here.json`)
        .then((r) => (r.ok ? (r.json() as Promise<HereSenses>) : null))
        .catch(() => null),
    );
  return hereCache.get(k)!;
}

const lexCache = new Map<string, Promise<Record<string, LexEntry>>>();
export async function lexicon(num: string): Promise<LexEntry | null> {
  const shard = lexiconShard(num);
  if (!shard) return null;
  if (!lexCache.has(shard))
    lexCache.set(
      shard,
      fetch(`/lexicon/${shard}.json`)
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({})),
    );
  return (await lexCache.get(shard)!)[num] ?? null;
}

/** One verse's AI word links for the card: the source words ([as printed, lemma, number]) and, for each tag in order, which of them it renders. */
export type VerseLinks = { g: [string, string, string][]; t: number[][] };
const linkCache = new Map<string, Promise<Record<string, VerseLinks> | null>>();
export function loadLinks(version: string, book: string): Promise<Record<string, VerseLinks> | null> {
  // (beta numbers have no translation links: the numbers sit on the original's own words)
  const folder = aiLinked(version, book) && !betaLinked(version, book) ? tagFolder(version, book) : null;
  if (!folder) return Promise.resolve(null);
  const k = `${folder}/${book}`;
  if (!linkCache.has(k))
    linkCache.set(
      k,
      fetch(`/strongs/${folder}/${book}.links.json`)
        .then((r) => (r.ok ? (r.json() as Promise<Record<string, VerseLinks>>) : null))
        .catch(() => null),
    );
  return linkCache.get(k)!;
}

/**
 * The source words behind the tag at `offset` in this verse (a tapped word, or a number's place: just after its word),
 * as [as printed, lemma, number]; [] when none. Tags are placed the way spans() places them, keeping each one's index.
 */
export function linkedWords(text: string, tags: Tag[] | undefined, links: VerseLinks | undefined, offset: number): [string, string, string][] {
  if (!tags || !links) return [];
  const lower = text.toLowerCase();
  let pos = 0;
  for (let i = 0; i < tags.length; i++) {
    const surface = tags[i][0];
    if (!surface) continue;
    const at = findWhole(text, lower, surface, pos);
    if (at < 0) continue;
    pos = at + surface.length;
    if (at <= offset && offset <= pos) return (links.t[i] ?? []).map((j) => links.g[j]).filter(Boolean);
  }
  return [];
}

/** A tag placed on the text; `tag` = its index in the verse's tags (the Gita's per-place meanings are keyed by it). */
export type Span = { start: number; end: number; nums: string[]; tag?: number };

const LETTER = /[\p{L}\p{M}\p{N}]/u;
/** Chinese characters: written without spaces, so two of them side by side can be a word boundary. */
export const HAN = /\p{Script=Han}/u;
/**
 * Is text[start, end) a whole word (no letter glued on either side)? Chinese has no spaces between words, so a Han
 * character next to a Han word does not glue (the Chinese tags are cut on word boundaries by scripts/segment-zh.py,
 * and realign-strongs.ts keeps only tags this search places on their own word). Latin, Cyrillic etc. are unchanged.
 */
const whole = (text: string, start: number, end: number) => {
  const a = text.charAt(start - 1), b = text.charAt(end);
  return (!LETTER.test(a) || (HAN.test(a) && HAN.test(text.charAt(start)))) && (!LETTER.test(b) || (HAN.test(b) && HAN.test(text.charAt(end - 1))));
};

/** The next place `surface` sits in `text` from `pos` as a whole word (exact case first, then any case), or -1. */
function findWhole(text: string, lower: string, surface: string, pos: number) {
  for (const [hay, needle] of [
    [text, surface],
    [lower, surface.toLowerCase()],
  ]) {
    for (let i = hay.indexOf(needle, pos); i >= 0; i = hay.indexOf(needle, i + 1)) if (whole(text, i, i + needle.length)) return i;
  }
  return -1;
}

/**
 * Where each tagged word sits in our verse text (searched in order; the tags follow the text). A tag matches a whole
 * word ("in" is not found inside "beginning"); a surface that only occurs inside a longer word is left out.
 * Chinese words have no spaces around them, so there a Han word between Han characters counts as whole (see whole).
 */
export function spans(text: string, tags: Tag[]): Span[] {
  const out: Span[] = [];
  const lower = text.toLowerCase();
  let pos = 0;
  for (const [t, [surface, ...nums]] of tags.entries()) {
    if (!surface) continue;
    const i = findWhole(text, lower, surface, pos);
    if (i < 0) continue;
    out.push({ start: i, end: i + surface.length, nums, tag: t });
    pos = i + surface.length;
  }
  return out;
}

/** The code point holding the UTF-16 index i, as [start, end) (a character outside the BMP is two units: 𠀀). */
export function codePointSpan(text: string, i: number): [number, number] {
  if (i > 0 && /[\uDC00-\uDFFF]/.test(text.charAt(i)) && /[\uD800-\uDBFF]/.test(text.charAt(i - 1))) i--;
  const c = text.codePointAt(i);
  return [i, i + (c !== undefined && c > 0xffff ? 2 : 1)];
}
/** The code point just before the UTF-16 offset, as [start, end). */
export const codePointBefore = (text: string, offset: number): [number, number] => codePointSpan(text, offset - 1);

/**
 * The word a tap in Words mode lands on (components/word-study.tsx pickWord), and its tag if it has one. `offset` is the
 * caret's place in the text. The run of letters around it, and the tag whose word touches the caret (as before Dec 29).
 * `han` (only for a version with Chinese tags, cuv-s: TAGGED): a run of Han characters is a clause there, not a word, so
 * the word is the tagged word that holds the tapped character (`char`, its UTF-16 index, when the caller knows which side
 * of the caret was tapped; else the one after the caret), or that one character (a whole code point) when no tag holds
 * it. Without `han` (cuv-t, Japanese, classical Chinese texts, every other version) a tap works as it always did.
 */
export function tapWord(text: string, offset: number, sp: Span[] | undefined, han = false, char?: number): { word: string; hit?: Span } {
  for (const m of text.matchAll(/[\p{L}\p{M}\p{N}'’]+/gu)) {
    const a = m.index ?? 0, z = a + m[0].length;
    if (offset < a || offset > z) continue;
    if (!han || !HAN.test(m[0])) return { word: m[0].replace(/^['’]+|['’]+$/g, ""), hit: sp?.find((s) => s.start <= offset && offset <= s.end) };
    const [i, e] = codePointSpan(text, Math.min(Math.max(char ?? offset, a), z - 1));
    const hit = sp?.find((s) => s.start <= i && i < s.end);
    return hit ? { word: text.slice(hit.start, hit.end), hit } : { word: text.slice(i, e) };
  }
  return { word: "" };
}

/** Strong's derivation note for "Comes from: …": its own leading "from" dropped ("from H7218" → "H7218"). */
export function derivText(deriv: string | undefined): string {
  return (deriv ?? "").replace(/^\s*from\s+/i, "").trim();
}

/**
 * Strong's "KJV renders it" list in plain words. Strong's marks a rendering that is only part of a phrase (an idiom,
 * or a word added around it) with X or + ("[idiom]" in our Hebrew data); those get a * after them instead, and
 * phrase says whether any did (the card then explains the *).
 */
export function kjvRenderings(kjv: string | undefined): { text: string; phrase: boolean } {
  const src = (kjv ?? "").trim();
  // top-level items (commas inside brackets belong to their item: "chief(-est place, man, things)")
  const items: string[] = [];
  let depth = 0, from = 0;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === "(") depth++;
    else if (c === ")") depth = Math.max(0, depth - 1);
    else if (c === "," && depth === 0) items.push(src.slice(from, i)), (from = i + 1);
  }
  items.push(src.slice(from));
  const MARK = /\[(?:idiom|phrase)\]|(^|[\s(])[X+](?=\s)/g;
  let phrase = false;
  const out = items.map((raw, i) => {
    const end = i === items.length - 1 && /\.\s*$/.test(raw) ? "." : "";
    const item = end ? raw.replace(/\.\s*$/, "") : raw;
    if (!item.match(MARK)) return raw.trim();
    phrase = true;
    const clean = item.replace(MARK, "$1").replace(/\(\s+/g, "(").replace(/\s+\)/g, ")").replace(/\(\)/g, "").replace(/\s+/g, " ").trim();
    return `${clean}*${end}`;
  });
  return { text: out.join(", "), phrase };
}

/** KJV+ verses waiting for their numbers: those near the screen first, otherwise in the order they asked; the next max. */
export function nextSlice<T extends { v: string }>(waiting: T[], near: Set<string> | null, max: number): T[] {
  const first = near ? waiting.filter((j) => near.has(j.v)) : [];
  const rest = near ? waiting.filter((j) => !near.has(j.v)) : waiting;
  return [...first, ...rest].slice(0, max);
}

/** How far past a KJV+ number's own box (about 26×12 px) a tap still counts: on touch, enough for a ~32 px target. */
export function tapPad(w: number, h: number, coarse: boolean) {
  const target = coarse ? 32 : 0;
  return { x: Math.max(4, (target - w) / 2), y: Math.max(4, (target - h) / 2) };
}
