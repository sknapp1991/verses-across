/**
 * Letters as numbers, the letter key (Study lab v3, docs/study-lab-design-v3.md 5.2; my brother, hub fee6cfd5: he
 * doesn't read Hebrew or Greek, so "explain the letters"): each letter's sound in plain English, and which row of the
 * key a letter seen anywhere on the page belongs to (a final form, a Greek final sigma or an Arabic hamza seat lights
 * the letter it is a form of). Sounds are the usual teaching ones (Hebrew: modern Israeli; Greek: the classical
 * scholarly; Arabic: standard), kept short. Plain data: safe on the server, in the browser and in scripts.
 */
import { bareSpelling, type Script } from "./letter-values";

export const LETTER_SOUND: Record<Script, Record<string, string>> = {
  hebrew: {
    "א": "silent; it carries a vowel",
    "ב": "b, or v",
    "ג": "g, as in go",
    "ד": "d",
    "ה": "h",
    "ו": "v, or the vowel o or u",
    "ז": "z",
    "ח": "ch, as in Bach",
    "ט": "t",
    "י": "y, or the vowel i",
    "כ": "k, or kh",
    "ך": "kh, at the end of a word",
    "ל": "l",
    "מ": "m",
    "ם": "m, at the end of a word",
    "נ": "n",
    "ן": "n, at the end of a word",
    "ס": "s",
    "ע": "silent today; once a sound in the throat",
    "פ": "p, or f",
    "ף": "f, at the end of a word",
    "צ": "ts, as in cats",
    "ץ": "ts, at the end of a word",
    "ק": "k",
    "ר": "r",
    "ש": "sh, or s",
    "ת": "t",
  },
  greek: {
    α: "a",
    β: "b",
    γ: "g, as in go",
    δ: "d",
    ε: "e, short, as in pet",
    ϛ: "st; an old letter kept as the number 6",
    ζ: "z (zd)",
    η: "ē, a long e",
    θ: "th, as in thin",
    ι: "i",
    κ: "k",
    λ: "l",
    μ: "m",
    ν: "n",
    ξ: "x (ks)",
    ο: "o, short",
    π: "p",
    ϙ: "k; an old letter kept as the number 90",
    ρ: "r",
    σ: "s (written ς at the end of a word)",
    τ: "t",
    υ: "u, or y",
    φ: "ph (f)",
    χ: "ch, as in Bach",
    ψ: "ps",
    ω: "ō, a long o",
    ϡ: "ss; an old letter kept as the number 900",
  },
  arabic: {
    "ا": "a long a, or it carries a hamza",
    "ب": "b",
    "ج": "j",
    "د": "d",
    "ه": "h",
    "و": "w, or a long u",
    "ز": "z",
    "ح": "ḥ, a breathy h from the throat",
    "ط": "ṭ, a heavy t",
    "ي": "y, or a long i",
    "ك": "k",
    "ل": "l",
    "م": "m",
    "ن": "n",
    "س": "s",
    "ع": "ʿ, a sound from deep in the throat",
    "ف": "f",
    "ص": "ṣ, a heavy s",
    "ق": "q, a k from far back",
    "ر": "r, rolled",
    "ش": "sh",
    "ت": "t",
    "ث": "th, as in thin",
    "خ": "kh, as in Bach",
    "ذ": "dh, the th in this",
    "ض": "ḍ, a heavy d",
    "ظ": "ẓ, a heavy dh",
    "غ": "gh, a gargled r",
  },
};

/** Forms that are shown in the key under another letter's row (the key lists each counted letter once). */
const ROW_OF: Record<Script, Record<string, string>> = {
  hebrew: {},
  greek: { ς: "σ", ϲ: "σ", ϝ: "ϛ", ϟ: "ϙ", ͳ: "ϡ", "\u0345": "ι" },
  arabic: { "أ": "ا", "إ": "ا", "آ": "ا", "ٱ": "ا", "ء": "ا", "ة": "ه", "ى": "ي", "ئ": "ي", "ؤ": "و", "پ": "ب", "چ": "ج", "ژ": "ز", "ک": "ك", "گ": "ك", "ی": "ي", "ۀ": "ه", "ہ": "ه", "ھ": "ه", "ے": "ي" },
};

/** The key's row for a letter as it appears in a word ("ς" -> "σ", "أ" -> "ا"); the letter itself when it has a row. */
export function keyLetter(ch: string, script: Script): string {
  const c = script === "greek" ? ch.normalize("NFD").toLowerCase().charAt(0) || ch : ch;
  return Object.prototype.hasOwnProperty.call(ROW_OF[script], c) ? ROW_OF[script][c] : c;
}

/** A letter's sound, by its key row; "" when unknown. */
export const soundOf = (ch: string, script: Script) => LETTER_SOUND[script][keyLetter(ch, script)] ?? "";

/**
 * The counter's try words, English first ("love · אהבה ahavah · 13"): the English, the usual Latin spelling (each one
 * of KNOWN_SPELLINGS, so the letters shown are the usual ones, checked by scripts/test-letters-numbers.mts) and the
 * alphabet.
 */
export const TRY_WORDS: { en: string; say: string; script: Script }[] = [
  { en: "love", say: "ahavah", script: "hebrew" },
  { en: "life", say: "chai", script: "hebrew" },
  { en: "peace", say: "shalom", script: "hebrew" },
  { en: "one", say: "echad", script: "hebrew" },
  { en: "David", say: "David", script: "hebrew" },
  { en: "the Word", say: "logos", script: "greek" },
  { en: "love", say: "agape", script: "greek" },
  { en: "Jesus", say: "Iesous", script: "greek" },
  { en: "God", say: "theos", script: "greek" },
  { en: "light", say: "nur", script: "arabic" },
  { en: "peace", say: "salam", script: "arabic" },
  { en: "God", say: "Allah", script: "arabic" },
  { en: "truth", say: "haqq", script: "arabic" },
];

/**
 * "Count a word or name" both ways (my brother, hub fee6cfd5: "I type in peace. Comes up 2 letter word. They i type in
 * shalom, yet it shows peace. Why 1 way and not the other?"): a small English-to-original word list. Typing "peace"
 * with Hebrew picked offers שלום (shalom), and typing "shalom" shows "peace". `en` holds the English words that find it
 * (lower case; the first is the one shown), `word` its usual spelling, `say` its Latin spelling. Every entry is checked
 * by scripts/test-letters-numbers.mts (written in its own script, counts, and no two entries of one script share an
 * English word).
 */
export type EnWord = { en: string[]; word: string; say: string; script: Script };
export const EN_WORDS: EnWord[] = [
  // Hebrew
  { en: ["peace"], word: "שלום", say: "shalom", script: "hebrew" },
  { en: ["love"], word: "אהבה", say: "ahavah", script: "hebrew" },
  { en: ["life", "alive", "living"], word: "חי", say: "chai", script: "hebrew" },
  { en: ["one"], word: "אחד", say: "echad", script: "hebrew" },
  { en: ["word"], word: "דבר", say: "davar", script: "hebrew" },
  { en: ["light"], word: "אור", say: "or", script: "hebrew" },
  { en: ["god"], word: "אלהים", say: "Elohim", script: "hebrew" },
  { en: ["lord"], word: "אדני", say: "Adonai", script: "hebrew" },
  { en: ["truth"], word: "אמת", say: "emet", script: "hebrew" },
  { en: ["kindness", "mercy", "loving kindness", "lovingkindness"], word: "חסד", say: "chesed", script: "hebrew" },
  { en: ["king"], word: "מלך", say: "melekh", script: "hebrew" },
  { en: ["heaven", "heavens", "sky"], word: "שמים", say: "shamayim", script: "hebrew" },
  { en: ["earth", "land"], word: "ארץ", say: "eretz", script: "hebrew" },
  { en: ["man", "human", "mankind"], word: "אדם", say: "adam", script: "hebrew" },
  { en: ["spirit", "wind", "breath"], word: "רוח", say: "ruach", script: "hebrew" },
  { en: ["law", "teaching", "instruction"], word: "תורה", say: "torah", script: "hebrew" },
  { en: ["holy"], word: "קדוש", say: "qadosh", script: "hebrew" },
  { en: ["blessing"], word: "ברכה", say: "berakhah", script: "hebrew" },
  { en: ["heart"], word: "לב", say: "lev", script: "hebrew" },
  { en: ["father"], word: "אב", say: "av", script: "hebrew" },
  { en: ["mother"], word: "אם", say: "em", script: "hebrew" },
  { en: ["son"], word: "בן", say: "ben", script: "hebrew" },
  { en: ["water"], word: "מים", say: "mayim", script: "hebrew" },
  { en: ["wisdom"], word: "חכמה", say: "chokhmah", script: "hebrew" },
  { en: ["faith", "faithfulness"], word: "אמונה", say: "emunah", script: "hebrew" },
  { en: ["messiah", "anointed"], word: "משיח", say: "mashiach", script: "hebrew" },
  { en: ["wine"], word: "יין", say: "yayin", script: "hebrew" },
  { en: ["secret"], word: "סוד", say: "sod", script: "hebrew" },
  { en: ["serpent", "snake"], word: "נחש", say: "nachash", script: "hebrew" },
  { en: ["nature"], word: "הטבע", say: "ha-teva", script: "hebrew" },
  { en: ["amen"], word: "אמן", say: "amen", script: "hebrew" },
  { en: ["beginning"], word: "ראשית", say: "reshit", script: "hebrew" },
  // Greek
  { en: ["word", "the word"], word: "λόγος", say: "logos", script: "greek" },
  { en: ["love"], word: "ἀγάπη", say: "agapē", script: "greek" },
  { en: ["god"], word: "θεός", say: "theos", script: "greek" },
  { en: ["peace"], word: "εἰρήνη", say: "eirēnē", script: "greek" },
  { en: ["light"], word: "φῶς", say: "phōs", script: "greek" },
  { en: ["life"], word: "ζωή", say: "zōē", script: "greek" },
  { en: ["truth"], word: "ἀλήθεια", say: "alētheia", script: "greek" },
  { en: ["grace"], word: "χάρις", say: "charis", script: "greek" },
  { en: ["faith"], word: "πίστις", say: "pistis", script: "greek" },
  { en: ["hope"], word: "ἐλπίς", say: "elpis", script: "greek" },
  { en: ["lord"], word: "κύριος", say: "kyrios", script: "greek" },
  { en: ["spirit", "breath", "wind"], word: "πνεῦμα", say: "pneuma", script: "greek" },
  { en: ["wisdom"], word: "σοφία", say: "sophia", script: "greek" },
  { en: ["holy"], word: "ἅγιος", say: "hagios", script: "greek" },
  { en: ["fish"], word: "ἰχθύς", say: "ichthys", script: "greek" },
  { en: ["heaven", "sky"], word: "οὐρανός", say: "ouranos", script: "greek" },
  { en: ["world"], word: "κόσμος", say: "kosmos", script: "greek" },
  { en: ["son"], word: "υἱός", say: "huios", script: "greek" },
  { en: ["father"], word: "πατήρ", say: "patēr", script: "greek" },
  { en: ["beginning"], word: "ἀρχή", say: "archē", script: "greek" },
  { en: ["dove"], word: "περιστερά", say: "peristera", script: "greek" },
  { en: ["church", "assembly"], word: "ἐκκλησία", say: "ekklēsia", script: "greek" },
  { en: ["gospel", "good news"], word: "εὐαγγέλιον", say: "euangelion", script: "greek" },
  { en: ["saying"], word: "λέγων", say: "legōn", script: "greek" },
  // Arabic
  { en: ["peace"], word: "سلام", say: "salam", script: "arabic" },
  { en: ["light"], word: "نور", say: "nur", script: "arabic" },
  { en: ["god"], word: "الله", say: "Allah", script: "arabic" },
  { en: ["book"], word: "كتاب", say: "kitab", script: "arabic" },
  { en: ["truth"], word: "حق", say: "haqq", script: "arabic" },
  { en: ["mercy"], word: "رحمة", say: "rahma", script: "arabic" },
  { en: ["love"], word: "حب", say: "hubb", script: "arabic" },
  { en: ["one"], word: "واحد", say: "wahid", script: "arabic" },
  { en: ["heart"], word: "قلب", say: "qalb", script: "arabic" },
  { en: ["knowledge"], word: "علم", say: "ilm", script: "arabic" },
  { en: ["faith"], word: "إيمان", say: "iman", script: "arabic" },
  { en: ["prophet"], word: "نبي", say: "nabi", script: "arabic" },
];

/** Typed text as the lists compare it: lower case, Greek and Latin marks off ("Agapē" -> "agape"), spaces tidied. */
const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[-’']/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** The list's English as shown: its entries are lower case (so typing finds them); the names of God take capitals. */
const SHOWN_EN: Record<string, string> = { god: "God", lord: "Lord" };
const shownEnglish = (en: string) => (Object.prototype.hasOwnProperty.call(SHOWN_EN, en) ? SHOWN_EN[en] : en);

/** The original word for an English word in a script ("peace", hebrew -> שלום); undefined when the list has none. */
export function wordForEnglish(text: string, script: Script): EnWord | undefined {
  const t = plain(text);
  if (!t) return undefined;
  for (const w of EN_WORDS) if (w.script === script && w.en.indexOf(t) >= 0) return w;
  return undefined;
}

/** The list's English for a word already in its own letters, by its counted letters ("שָׁלוֹם" -> shalom, "peace"). */
export function englishForWord(word: string, script: Script): { say: string; means: string } | undefined {
  const bare = bareSpelling(word, script);
  if (!bare) return undefined;
  for (const w of EN_WORDS) if (w.script === script && bareSpelling(w.word, script) === bare) return { say: w.say, means: shownEnglish(w.en[0]) };
  return undefined;
}

/** The same English word in the other alphabets ("peace": Greek εἰρήνη, Arabic سلام). */
export function otherScriptsFor(text: string, script: Script): EnWord[] {
  const t = plain(text);
  return t ? EN_WORDS.filter((w) => w.script !== script && w.en.indexOf(t) >= 0) : [];
}

/**
 * The English for a word typed in Latin letters ("shalom" -> "peace", "logos" -> "word"), from the word list and the
 * try words; undefined when neither has it.
 */
export function englishForSpelling(text: string, script: Script): string | undefined {
  const t = plain(text);
  if (!t) return undefined;
  for (const w of EN_WORDS) if (w.script === script && plain(w.say) === t) return shownEnglish(w.en[0]);
  for (const w of TRY_WORDS) if (w.script === script && plain(w.say) === t) return w.en;
  return undefined;
}
