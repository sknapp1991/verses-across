/**
 * Letters as numbers, the letter key (Study lab v3, docs/study-lab-design-v3.md 5.2; my brother, hub fee6cfd5: he
 * doesn't read Hebrew or Greek, so "explain the letters"): each letter's sound in plain English, and which row of the
 * key a letter seen anywhere on the page belongs to (a final form, a Greek final sigma or an Arabic hamza seat lights
 * the letter it is a form of). Sounds are the usual teaching ones (Hebrew: modern Israeli; Greek: the classical
 * scholarly; Arabic: standard), kept short. Plain data: safe on the server, in the browser and in scripts.
 */
import type { Script } from "./letter-values";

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
  { en: "light", say: "nur", script: "arabic" },
  { en: "peace", say: "salam", script: "arabic" },
];
