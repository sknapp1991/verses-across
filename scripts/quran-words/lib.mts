/**
 * Quran word by word (docs/quran-word-by-word-plan.md): the shared pieces of the build and the two checks.
 *  - words(): a Tanzil verse split into the words the reader sees (rule 2 of the plan)
 *  - translit(): a simple, rule-based transliteration of one Uthmani word, read on its own (rule 3)
 *  - loadGlosses() / loadTanzil() / loadEnglish(): the files
 * Nothing here comes from any word-by-word Quran: the glosses are ours (data/quran-words/), the Arabic is Tanzil's.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const GLOSS_DIR = path.join(ROOT, "data", "quran-words");

/* ---------- 2. word splitting ---------- */
/** Quranic pause and section signs that Tanzil writes as their own space-separated "word" (ۖ ۗ ۘ ۙ ۚ ۛ ۜ ۞ ۩). */
export const MARK_ONLY = /^[\u06D6-\u06DC\u06DE\u06E9]+$/;
/**
 * The words of one verse as shown, in reading order. A pause sign (ۚ etc.) stays with the word before it, and the
 * section sign ۞ that opens some verses stays with the word after it, so every character of the verse is kept and
 * joining the words with single spaces gives the Tanzil verse back exactly (Tanzil's text is shown verbatim).
 */
export function words(verse: string): string[] {
  const out: string[] = [];
  let lead = "";
  for (const t of verse.split(" ").filter(Boolean)) {
    if (MARK_ONLY.test(t)) {
      if (out.length) out[out.length - 1] += ` ${t}`;
      else lead += `${t} `;
      continue;
    }
    out.push(lead + t);
    lead = "";
  }
  return out;
}
/** The word without its pause signs (for comparing forms). */
export const bare = (w: string) => w.split(" ").filter((t) => !MARK_ONLY.test(t)).join(" ");
/** The word's letters only (no vowels or signs): "the same word, any ending" for the consistency report. */
export const skeleton = (w: string) => bare(w).replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "").replace(/ٱ/g, "ا");

/* ---------- 3. transliteration ---------- */
const CONS: Record<string, string> = {
  ء: "ʾ", أ: "ʾ", إ: "ʾ", ؤ: "ʾ", ئ: "ʾ", ب: "b", ت: "t", ث: "th", ج: "j", ح: "ḥ", خ: "kh", د: "d", ذ: "dh", ر: "r", ز: "z",
  س: "s", ش: "sh", ص: "ṣ", ض: "ḍ", ط: "ṭ", ظ: "ẓ", ع: "ʿ", غ: "gh", ف: "f", ق: "q", ك: "k", ل: "l", م: "m", ن: "n", ه: "h",
  و: "w", ي: "y", ة: "t",
};
const SUN = new Set(["ت", "ث", "د", "ذ", "ر", "ز", "س", "ش", "ص", "ض", "ط", "ظ", "ل", "ن"]);
const VOWEL: Record<string, string> = { "\u064E": "a", "\u064F": "u", "\u0650": "i", "\u064B": "an", "\u064C": "un", "\u064D": "in" };
const isMark = (c: string) => /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/.test(c);

/**
 * A plain Latin spelling of one word read on its own (full vowels as written, the article's "l" joined to a sun
 * letter: "ar-raḥmāni"; "Allāh" for the name). Rule-based, so it can be wrong on rare spellings: the plan says so.
 */
export function translit(word: string): string {
  // a hamza written on a tatweel (يَـُٔودُهُۥ, ٱلْـَٔاخِرَة) is a letter of its own
  const w = bare(word)
    .replace(/\u0640([\u064B-\u0652]*)\u0654/g, "ء$1")
    .replace(/\u0640/g, "");
  // letters with the marks that follow each one
  const units: { ch: string; marks: string }[] = [];
  for (const c of w) {
    if (isMark(c) && units.length) units[units.length - 1].marks += c;
    else if (!isMark(c)) units.push({ ch: c, marks: "" });
  }
  let out = "";
  let prevVowel = ""; // the vowel the last letter carried ("a" / "u" / "i" / "an"…), "" after sukun or none
  let single = false; // the next letter's shadda is already written (the article's assimilated l: ar-raḥmān)
  for (let i = 0; i < units.length; i++) {
    const { ch, marks } = units[i];
    const next = units[i + 1];
    const silent = /[\u06DF\u06E0]/.test(marks); // ۟ ۠: written but not read
    if (silent) continue;
    if (ch === "ٱ") {
      // hamzat al-wasl: at the start "a" before the article, "i" otherwise; after a prefix (bi-, wa-) silent
      const article = next?.ch === "ل" && !/[\u064E-\u0650]/.test(next.marks);
      // ٱلَّذِى / ٱلَّتِى: the relative pronoun, one lam with shadda (alladhī)
      const relative = next?.ch === "ل" && next.marks.includes("\u0651");
      if (i === 0 || out === "") out += article || relative ? "a" : "i";
      if (article) {
        const after = units[i + 2];
        if (after?.ch === "ل" && after.marks.includes("\u0651") && units[i + 3]?.ch === "ه") {
          out += "llāh" + (VOWEL[after.marks.replace(/[^\u064B-\u0650]/g, "")] ?? "");
          // the name of God: ٱللَّهِ → allāhi; skip lam, lam, ha (ha's vowel read below)
          const ha = units[i + 3];
          const v = ha.marks.match(/[\u064B-\u0650]/)?.[0];
          out = out.replace(/(a|u|i|an|un|in)$/, "");
          if (v) out += VOWEL[v];
          i += 3;
          prevVowel = v ? VOWEL[v][0] : "";
          continue;
        }
        if (after && SUN.has(after.ch) && after.marks.includes("\u0651")) {
          out += `${CONS[after.ch]}-`; // the "l" takes the sun letter's sound: ar-raḥmān
          single = true;
        } else out += "l-";
        i += 1;
        prevVowel = "";
      }
      continue;
    }
    if (ch === "ا" || ch === "آ") {
      if (ch === "آ") out += (out ? "ʾ" : "") + "ā";
      else if (/[\u064E-\u0650]/.test(marks)) out += VOWEL[marks.match(/[\u064E-\u0650]/)![0]];
      else if (prevVowel === "a" && !out.endsWith("ā")) out = out.replace(/a$/, "") + "ā";
      // (an alif after -an is only the spelling of the ending; other bare alifs are silent too)
      prevVowel = "";
      continue;
    }
    if (ch === "ى" && !/[\u064B-\u0652]/.test(marks)) {
      // alif maqsura / the Uthmani final ya: a long vowel (or only the spelling of -an: hudan)
      if (prevVowel === "an") {
        /* hudan */
      } else if (marks.includes("\u0670") || prevVowel === "a") out = out.replace(/a$/, "") + "ā";
      else if (prevVowel === "i") out = out.replace(/i$/, "") + "ī";
      else out += "ā";
      prevVowel = "";
      continue;
    }
    if ((ch === "و" || ch === "ي" || ch === "ى") && marks.includes("\u0670") && !/[\u064B-\u0651]/.test(marks)) {
      // و / ى carrying a small alif is only the spelling of ā: ٱلصَّلَوٰة → aṣ-ṣalāh
      out = out.replace(/a$/, "") + "ā";
      prevVowel = "";
      continue;
    }
    if ((ch === "و" || ch === "ي") && !/[\u064B-\u0651]/.test(marks)) {
      // a long vowel: ū after u, ī after i; else the consonant w / y (diphthong aw / ay)
      if (ch === "و" && prevVowel === "u") {
        out = out.replace(/u$/, "") + "ū";
        prevVowel = "";
        continue;
      }
      if (ch === "ي" && prevVowel === "i") {
        out = out.replace(/i$/, "") + "ī";
        prevVowel = "";
        continue;
      }
    }
    // a consonant
    let c = ch === "ى" ? "y" : (CONS[ch] ?? "");
    if (ch === "ة" && !/[\u064B-\u0650]/.test(marks)) c = "h";
    if ((i === 0 || out.endsWith("l-")) && c === "ʾ") c = ""; // not written at the start: aʿūdhu, al-arḍ
    // a shadda on the first letter is the joining with the word before (لَّهُۥ after يَكُن): read alone, one letter
    out += marks.includes("\u0651") && i > 0 && !single ? c + c : c;
    single = false;
    const v = marks.match(/[\u064B-\u0650]/)?.[0];
    if (v) out += VOWEL[v];
    if (marks.includes("\u0670")) out = out.replace(/a$/, "") + "ā"; // dagger alif: long ā
    else if (ch === "ل" && marks.includes("\u0651") && marks.includes("\u064E") && units[i - 1]?.ch === "ل" && next?.ch === "ه" && i + 2 >= units.length)
      out = out.replace(/a$/, "") + "ā"; // the name after li-: lillāhi
    if (marks.includes("\u06E5")) out = out.replace(/u$/, "") + "ū"; // small waw: lahū
    if (marks.includes("\u06E6")) out = out.replace(/i$/, "") + "ī"; // small ya: bihī
    prevVowel = v ? VOWEL[v] : "";
  }
  return out;
}

/* ---------- files ---------- */
export type GlossWord = [arabic: string, gloss: string] | [arabic: string, gloss: string, note: string];
export type GlossFile = { surah: number; by: string; written: string; verses: Record<string, GlossWord[]> };

export function loadTanzil(surah: number): Record<string, string> {
  const j = JSON.parse(readFileSync(path.join(ROOT, "data", "texts", "quran", "tanzil", "quran", `${surah}.json`), "utf8")) as { verses: { v: string; t: string }[] };
  return Object.fromEntries(j.verses.map((v) => [v.v, v.t]));
}
/** The public-domain English beside the glosses: Pickthall first, Rodwell and Sale as second witnesses. */
export const ENGLISH = ["pickthall", "rodwell", "sale"] as const;
export function loadEnglish(version: string, surah: number): Record<string, string> {
  const f = path.join(ROOT, "data", "texts", "quran", version, "quran", `${surah}.json`);
  if (!existsSync(f)) return {};
  const j = JSON.parse(readFileSync(f, "utf8")) as { verses: { v: string; t: string; to?: string }[] };
  const out: Record<string, string> = {};
  for (const v of j.verses) out[v.v] = v.t;
  return out;
}
export function glossSurahs(dir = GLOSS_DIR): number[] {
  return readdirSync(dir)
    .map((f) => /^(\d{3})\.json$/.exec(f)?.[1])
    .filter((x): x is string => !!x)
    .map(Number)
    .sort((a, b) => a - b);
}
export const loadGlosses = (surah: number, dir = GLOSS_DIR): GlossFile => JSON.parse(readFileSync(path.join(dir, `${String(surah).padStart(3, "0")}.json`), "utf8"));
/** A gloss file written the way the sources are laid out: one word per line, easy to read and diff. */
export function serialize(g: GlossFile): string {
  const verses = Object.entries(g.verses)
    .map(([v, ws]) => `    ${JSON.stringify(v)}: [\n${ws.map((w) => `      ${JSON.stringify(w)}`).join(",\n")}\n    ]`)
    .join(",\n");
  return `{\n  "surah": ${g.surah},\n  "by": ${JSON.stringify(g.by)},\n  "written": ${JSON.stringify(g.written)},\n  "verses": {\n${verses}\n  }\n}\n`;
}
