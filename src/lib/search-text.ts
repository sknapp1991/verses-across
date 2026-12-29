/**
 * Word normalisation shared by the index builder (scripts/build-search.ts) and the browser,
 * so a query matches exactly the forms that were indexed.
 *
 * - lower case, accents / vowel points / cantillation removed (Latin, Greek, Cyrillic, Hebrew niqqud and
 *   cantillation, Arabic harakat and Quranic marks): "Θεὸς" → "θεος", "אֱלֹהִים" → "אלהים", "señor" → "senor"
 * - BUT the vowel signs of Indic scripts (Devanagari, Bengali, Gurmukhi, Gujarati, Tamil… and Thai, Tibetan,
 *   Myanmar, Khmer) are letters, not accents, and are kept: "प्रेम" (love) stays apart from "परम" (supreme).
 *   (Non-English user test, Dec 23: stripping them merged दिन/दान, राम/रम and broke suggestions.)
 * - Arabic letter variants folded the way people type: alef forms (أ إ آ ٱ) → ا, ى and Persian ی → ي,
 *   Persian ک → ك, ة → ه, tatweel removed; ؤ/ئ → و/ي (their hamza is a combining mark after NFD).
 * - The Qur'an's Uthmani spelling (Tanzil) meets modern spelling: the dagger alif (ٰ) is read as ا
 *   ("ٱلْكِتَٰبُ" → "الكتاب", "ٱلْعَٰلَمِينَ" → "العالمين"), "وٰة" as "اة" ("ٱلصَّلَوٰةَ" → "الصلاه" = "الصلاة"),
 *   "ءا" as "ا" ("ٱلْقُرْءَانُ" → "القران" = "القرآن"), a final "ىٰ" as "ى" and a mid-word one as "ا" (التوراة),
 *   small yeh (ۦ ۧ) as ي except a final هِۦ (= به), small waw (ۥ) dropped.
 *   Where modern spelling drops the dagger alif instead ("هَٰذَا" = "هذا", "ٱلرَّحْمَٰنِ" = "الرحمن") the
 *   index also holds that form: see wordForms / indexWords. Accepted false merges: the note above normalizeWord.
 * - the Devanagari nukta is folded (ज़ = ज); every other Indic mark is kept.
 * - the Yiddish ligatures װ ױ ײ are read as וו וי יי (the texts use the ligatures, keyboards type two letters).
 * - words split on anything that is not a letter or digit (apostrophes, the Hebrew maqaf, etc.)
 *
 * Safari 15.6: Unicode property escapes (\p{…}, Safari 11.1+) with the u flag only; no lookbehind, no v flag.
 */

/** Letters + combining marks + digits: a "word" as it appears in the text (marks still attached). */
export const RAW_WORD = /[\p{L}\p{M}\p{N}]+/gu;

/** Combining marks that are part of the letter in Indic and other Brahmic scripts (kept, never folded). */
const KEEP_MARK = /[\u0900-\u0DFF\u0E00-\u0FFF\u1000-\u109F\u1780-\u17FF\u1CD0-\u1CFF\uA8E0-\uA8FF\u{11000}-\u{11FFF}]/u;
const MARK = /\p{M}/gu;
const DAGGER = "\u0670";
/** Arabic marks that may sit between a letter and a following dagger alif (harakat, maddah, Quranic marks). */
const AR_MARKS = "[\\u064B-\\u065F\\u06D6-\\u06DC\\u06DF-\\u06E4\\u06E7\\u06E8\\u06EA-\\u06ED]*";
const arRe = (src: string, flags = "") => new RegExp(src.split("M").join(AR_MARKS), flags);
/** ىٰ at the end of a word (no lookbehind: each call gets one word, so $ is the word's end) */
const YEH_DAGGER_END = arRe("\\u0649(M)\\u0670(M)$");
const YEH_DAGGER = arRe("\\u0649(M)\\u0670", "g");
/** هِۦ at the end of a word: the pronoun's long vowel */
const HEH_SMALL_YEH_END = arRe("\\u0647(M)\\u06E6(M)$");
/** A dagger alif chosen to be read as ا (a private-use placeholder, never in the texts). */
const ALIF_MARK = "\uE000";
const WAW_DAGGER_TAH = arRe("\\u0648(M)\\uE000(M)\\u0629", "g");
const WAW_DAGGER_ALIF = arRe("\\u0648(M)\\uE000(M)\\u0627", "g");

/** The rules that do not depend on how a dagger alif is read. */
function prep(nfd: string): string {
  let s = nfd;
  if (s.includes(DAGGER))
    s = s
      // ىٰ is a plain ى at the end of a word (عَلَىٰ = على, مُوسَىٰ = موسى) and an alif inside one
      // (ٱلتَّوْرَىٰةَ = التوراة, ٱصْطَفَىٰكِ = اصطفاك, هُدَىٰهُمْ = هداهم, تُقَىٰةً = تقاة)
      .replace(YEH_DAGGER_END, "\u0649$1$2")
      .replace(YEH_DAGGER, "\u0627$1");
  // بِهِۦ, قَوْمِهِۦ: a small yeh after a final ه is the pronoun's long vowel; modern spelling leaves it out (به, قومه)
  if (s.includes("\u06E6")) s = s.replace(HEH_SMALL_YEH_END, "\u0647$1$2");
  return s;
}

/** `mask` bit i set: the i-th remaining dagger alif is read as ا; clear: it is dropped. */
function fold(prepped: string, mask: number): string {
  let s = prepped;
  if (s.includes(DAGGER)) {
    let i = 0;
    s = s.replace(/\u0670/g, () => ((mask >> i++) & 1 ? ALIF_MARK : ""));
    // Uthmani وٰة / وٰا are modern اة / ا (صلوٰة = صلاة, زكوٰة = زكاة, حيوٰة = حياة, ٱلرِّبَوٰا۟ = الربا)
    s = s.replace(WAW_DAGGER_TAH, "\u0627$1$2\u0629").replace(WAW_DAGGER_ALIF, "\u0627$1$2").split(ALIF_MARK).join("\u0627");
  }
  return s
    .replace(/[\u06E6\u06E7]/g, "\u064A") // Uthmani small yeh / small high yeh = a yeh modern spelling writes (إِبْرَٰهِـۧمَ, ٱلنَّبِيِّـۧنَ)
    .replace(/\u05F0/g, "\u05D5\u05D5") // Yiddish ligatures װ ױ ײ (in the texts) = the two letters keyboards type
    .replace(/\u05F1/g, "\u05D5\u05D9")
    .replace(/\u05F2/g, "\u05D9\u05D9")
    .replace(/\u093C/g, "") // Devanagari nukta: ज़ = ज, फ़ = फ (Hindi spells loanwords both ways); the one Indic mark folded
    .replace(MARK, (m) => (KEEP_MARK.test(m) ? m : ""))
    .replace(/[\u06E5\u0640]/g, "") // Uthmani small waw (modern spelling leaves it out: إِنَّهُۥ = إنه), tatweel
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ءا/g, "ا") // Uthmani ءا = modern آ (ءَامَنُوا = آمنوا, ٱلْقُرْءَانُ = القرآن)
    .replace(/[ىی]/g, "ي")
    .replace(/ک/g, "ك")
    .replace(/ة/g, "ه")
    .toLowerCase()
    .normalize("NFC");
}

/*
 * Accepted false merges (the price of matching how people actually type Arabic; usual in Arabic search engines):
 * - ى = ي: على (on) and علي (Ali) are one word to search, and so are other words ending -ى / -ي.
 * - ة = ه: a word ending in ta marbuta meets the same letters ending in ha (محبة = محبه, but also a feminine noun
 *   and a "his" form that happen to share letters).
 * - ءا = ا: a hamza on the line before an alif (rare in modern text, e.g. جاءا) meets the plain alif.
 * - from NFD: أ إ آ = ا, ؤ = و, ئ = ي (the hamza is a combining mark), so سأل = سال.
 */

export function normalizeWord(raw: string): string {
  return fold(prep(raw.normalize("NFD")), -1);
}

/**
 * Every normalised form a word is indexed (and highlighted) under: normalizeWord's (every dagger alif read as ا),
 * plus each other way of reading its dagger alifs as ا or not (all combinations up to 3 of them, else all or none):
 * Uthmani "هَٰذَا" is typed "هذا", "ٱلْكِتَٰبُ" "الكتاب", and "ٱلسَّمَـٰوَٰتِ" both "السماوات" and "السموات".
 */
export function wordForms(raw: string): string[] {
  const p = prep(raw.normalize("NFD"));
  const n = p.split(DAGGER).length - 1;
  if (!n) {
    const a = fold(p, -1);
    return a ? [a] : [];
  }
  const masks = n <= 3 ? Array.from({ length: 1 << n }, (_, i) => (1 << n) - 1 - i) : [-1, 0];
  const all = fold(p, -1);
  // Forms that drop a dagger alif are kept only when they are the usual modern spelling (هذا, ذلك, الرحمن…);
  // otherwise كتب would find every الكتاب and الكتب (books) would find الكتاب (Fable, Dec 23).
  const forms = masks.map((m) => fold(p, m)).filter((f) => f === all || DROPPED_OK.has(f.replace(/^(?:وال|فال|بال|كال|لل|ال|و|ف|ب|ك|ل)(?=..)/, "")) || DROPPED_OK.has(f));
  return [...new Set(forms)].filter(Boolean);
}

/** Usual modern spellings that leave out a dagger alif (normalised: no hamza, ة→ه, ى→ي). Prefix-stripped forms also match. */
const DROPPED_OK = new Set(
  ["هذا", "هذه", "هذان", "هذين", "ذلك", "ذلكم", "ذلكما", "كذلك", "لكن", "لكنه", "لكنهم", "اولئك", "اولي", "اولو", "هولاء", "ههنا", "هكذا",
   "الرحمن", "رحمن", "اله", "الله", "لله", "الاله", "الهه", "الهكم", "الهنا", "اللهم", "السموات", "سموات", "الصلوه", "صلوه", "الزكوه", "زكوه",
   "الحيوه", "حيوه", "التورىه", "التوريه", "طه", "يس", "ابرهيم", "اسمعيل", "اسحق", "سليمن", "هرون", "لقمن", "داود"].map((w) => fold(prep(w.normalize("NFD")), -1)),
);

/** All normalised words of a text, in order (duplicates kept). */
export function words(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(RAW_WORD)) {
    const w = normalizeWord(m[0]);
    if (w) out.push(w);
  }
  return out;
}

/** Every form a text's words are indexed under (words() plus the Uthmani dagger-alif alternates). */
export function indexWords(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(RAW_WORD)) out.push(...wordForms(m[0]));
  return out;
}

/** File name for an index shard: the prefix as hex code points ("da" → "64-61"), safe on every file system. */
export function shardFile(prefix: string): string {
  return [...prefix].map((c) => c.codePointAt(0)!.toString(16)).join("-") || "_";
}

/** Per-version index metadata (public/search/<version>/meta.json). */
export type SearchMeta = {
  version: string;
  /**
   * Books present in this version, in reading order. Per chapter: the number of verse slots when they
   * are simply verses 1…n, otherwise the list of verse ids in order (e.g. ["1","1a","2"]).
   */
  books: [book: string, chapters: (number | string[])[]][];
  /** Shard prefixes; a word lives in the shard with the longest prefix that starts it. */
  shards: string[];
  words: number;
};

/** A shard: word → delta-encoded verse ordinals (each ordinal = position in this version's verse order). */
export type SearchShard = Record<string, number[]>;
