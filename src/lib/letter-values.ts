/**
 * Letters as numbers, as the three traditions count them (my brother's ticket c74b9402, Nov 25: the hidden layer; the
 * refresh, hub fee6cfd5). The conventions, stated so a count can be checked by hand:
 *
 * - Hebrew gematria, the standard count (mispar hechrechi): aleph 1 … tet 9, yod 10 … tsadi 90, qof 100 … tav 400. The
 *   five final forms (ך ם ן ף ץ) count as their usual letter. A second, "great" count (mispar gadol) gives the finals
 *   500–900; it is offered as an option, never the default.
 * - Greek isopsephy, the Milesian (alphabetic) numerals: alpha 1 … theta 9, iota 10 … koppa 90, rho 100 … sampi 900,
 *   with the three old letters kept as numerals: digamma/stigma 6, koppa 90, sampi 900. Capitals count as small
 *   letters, final sigma (and the lunate ϲ) as sigma; an iota written under a letter counts as an iota.
 * - Arabic abjad in the eastern (Mashriqi) order: alif 1 … ya 10 … qaf 100 … ghayn 1000. The western (Maghribi) order
 *   differs in six letters (ص 60, ض 90, س 300, ظ 800, غ 900, ش 1000) and is offered as an option. Hamza on a seat
 *   counts as its seat (أ إ آ 1, ؤ 6, ئ 10); a lone hamza counts 1, as alif, as many counters do (some leave it out);
 *   ta marbuta (ة) counts 5, as ha (some count it 400, as ta). The Persian letters take the value of the Arabic letter
 *   they grew from (پ 2, چ 3, ژ 7, گ 20; ک 20, ی 10).
 *
 * Only base letters count: vowel points, cantillation, accents, breathings, the small "dagger" alif, the small waw and
 * ya of the Uthmani script, and other marks are left out, as the traditional counts do. A count follows the spelling
 * as written, so the same word spelled fuller or shorter can differ. The scripture text itself is never changed: these
 * functions only read it.
 */
export type Script = "hebrew" | "greek" | "arabic";
export type Letter = { ch: string; value: number; word: number };
/** Which count: "standard" everywhere; "gadol" (Hebrew finals 500–900) and "maghribi" (the western abjad) as options. */
export type Variant = "standard" | "gadol" | "maghribi";

const HEBREW: Record<string, number> = {
  "א": 1, "ב": 2, "ג": 3, "ד": 4, "ה": 5, "ו": 6, "ז": 7, "ח": 8, "ט": 9,
  "י": 10, "כ": 20, "ך": 20, "ל": 30, "מ": 40, "ם": 40, "נ": 50, "ן": 50, "ס": 60, "ע": 70, "פ": 80, "ף": 80, "צ": 90, "ץ": 90,
  "ק": 100, "ר": 200, "ש": 300, "ת": 400,
};
const HEBREW_GADOL: Record<string, number> = { ...HEBREW, "ך": 500, "ם": 600, "ן": 700, "ף": 800, "ץ": 900 };
const GREEK: Record<string, number> = {
  α: 1, β: 2, γ: 3, δ: 4, ε: 5, ϛ: 6, ϝ: 6, ζ: 7, η: 8, θ: 9,
  ι: 10, κ: 20, λ: 30, μ: 40, ν: 50, ξ: 60, ο: 70, π: 80, ϙ: 90, ϟ: 90,
  ρ: 100, σ: 200, ς: 200, ϲ: 200, τ: 300, υ: 400, φ: 500, χ: 600, ψ: 700, ω: 800, ϡ: 900, ͳ: 900,
  "\u0345": 10, // the iota written under a letter (ἀρχῇ) is an iota and counts as one
};
const ARABIC: Record<string, number> = {
  "ا": 1, "أ": 1, "إ": 1, "آ": 1, "ٱ": 1, "ء": 1, "ب": 2, "ج": 3, "د": 4, "ه": 5, "ة": 5, "و": 6, "ؤ": 6, "ز": 7, "ح": 8, "ط": 9,
  "ي": 10, "ى": 10, "ئ": 10, "ك": 20, "ل": 30, "م": 40, "ن": 50, "س": 60, "ع": 70, "ف": 80, "ص": 90,
  "ق": 100, "ر": 200, "ش": 300, "ت": 400, "ث": 500, "خ": 600, "ذ": 700, "ض": 800, "ظ": 900, "غ": 1000,
  // Persian (and Urdu) letters, valued as the Arabic letter each grew from
  "پ": 2, "چ": 3, "ژ": 7, "ک": 20, "گ": 20, "ی": 10, "ۀ": 5, "ہ": 5, "ھ": 5, "ے": 10,
};
const ARABIC_MAGHRIBI: Record<string, number> = { ...ARABIC, "ص": 60, "ض": 90, "س": 300, "ظ": 800, "غ": 900, "ش": 1000 };

const tableFor = (script: Script, variant: Variant = "standard"): Record<string, number> =>
  script === "hebrew" ? (variant === "gadol" ? HEBREW_GADOL : HEBREW) : script === "greek" ? GREEK : variant === "maghribi" ? ARABIC_MAGHRIBI : ARABIC;

/** One letter's value (0 for a mark or anything not counted). Greek capitals and accented letters are folded first. */
export function letterValue(ch: string, script: Script, variant: Variant = "standard"): number {
  const t = tableFor(script, variant);
  if (script !== "greek") return t[ch] ?? 0;
  let n = 0;
  for (const c of ch.normalize("NFD").toLowerCase()) n += t[c] ?? 0;
  return n;
}

/**
 * A verse's words as the counts see them: split at spaces (and, in Hebrew, at the maqaf that joins short words, as the
 * interlinear does), leaving out the paragraph marks פ and ס that stand alone after some verses (they aren't words).
 */
export function tokensOf(text: string, script: Script): string[] {
  const parts = text.split(script === "hebrew" ? /[\s\u05BE]+/ : /\s+/).filter(Boolean);
  return script === "hebrew" ? parts.filter((w) => !/^[\u05E4\u05E1]$/.test(w)) : parts;
}

/** The counted letters of a verse, in reading order, each with its value and which word it is in. */
export function lettersOf(text: string, script: Script, variant: Variant = "standard"): Letter[] {
  const table = tableFor(script, variant);
  const out: Letter[] = [];
  let word = 0;
  for (const tok of tokensOf(text, script)) {
    // Greek: accents and breathings come apart from their letters (NFD) and are dropped; capitals count as small letters
    const src = script === "greek" ? tok.normalize("NFD").toLowerCase() : tok;
    let any = false;
    for (const ch of src) {
      const v = table[ch];
      if (v) {
        out.push({ ch, value: v, word });
        any = true;
      }
    }
    if (any) word++;
  }
  return out;
}

export const valueOf = (text: string, script: Script, variant: Variant = "standard") => lettersOf(text, script, variant).reduce((n, l) => n + l.value, 0);

/** The verse's words with their values (as written, punctuation trimmed), in the same order lettersOf numbers them. */
export function wordsOf(text: string, script: Script, variant: Variant = "standard"): { text: string; value: number }[] {
  return tokensOf(text, script)
    .map((w) => ({ text: w.replace(/[\u05C3,.;:\u00B7\u0387]+$/u, ""), value: valueOf(w, script, variant) }))
    .filter((w) => w.value > 0);
}

/** A word reduced to its counted letters only (no points, accents or marks; Greek in small letters): how the "same
 *  value" lists group spellings (scripts/build-letter-sums.mts). */
export const bareSpelling = (word: string, script: Script) => lettersOf(word, script).map((l) => l.ch).join("");

/** Which script a piece of text is written in, from its first letter that any of the three tables knows. */
export function scriptOf(text: string): Script | null {
  for (const ch of text.normalize("NFD")) {
    if (/[\u05D0-\u05EA]/.test(ch)) return "hebrew";
    if (/[\u0370-\u03FF\u1F00-\u1FFF]/.test(ch) && letterValue(ch, "greek")) return "greek";
    if (/[\u0600-\u06FF]/.test(ch) && ARABIC[ch]) return "arabic";
  }
  return null;
}

/* ---------------- the letters, for the tables and the on-screen keyboard ---------------- */

export type LetterRow = { ch: string; name: string; value: number; note?: string };

/** The Hebrew alphabet in order, with the five final forms after their letters. */
export const HEBREW_LETTERS: LetterRow[] = [
  ["א", "aleph"], ["ב", "bet"], ["ג", "gimel"], ["ד", "dalet"], ["ה", "he"], ["ו", "vav"], ["ז", "zayin"], ["ח", "chet"], ["ט", "tet"],
  ["י", "yod"], ["כ", "kaf"], ["ך", "final kaf"], ["ל", "lamed"], ["מ", "mem"], ["ם", "final mem"], ["נ", "nun"], ["ן", "final nun"],
  ["ס", "samekh"], ["ע", "ayin"], ["פ", "pe"], ["ף", "final pe"], ["צ", "tsadi"], ["ץ", "final tsadi"],
  ["ק", "qof"], ["ר", "resh"], ["ש", "shin"], ["ת", "tav"],
].map(([ch, name]) => ({ ch, name, value: HEBREW[ch], ...(name.startsWith("final") ? { note: `${HEBREW_GADOL[ch]} in the great count` } : {}) }));

/** The Greek numerals in their number order: the 24 letters with the three old ones in their places. */
export const GREEK_LETTERS: LetterRow[] = [
  ["α", "alpha"], ["β", "beta"], ["γ", "gamma"], ["δ", "delta"], ["ε", "epsilon"], ["ϛ", "stigma (digamma)"], ["ζ", "zeta"], ["η", "eta"], ["θ", "theta"],
  ["ι", "iota"], ["κ", "kappa"], ["λ", "lambda"], ["μ", "mu"], ["ν", "nu"], ["ξ", "xi"], ["ο", "omicron"], ["π", "pi"], ["ϙ", "koppa"],
  ["ρ", "rho"], ["σ", "sigma"], ["τ", "tau"], ["υ", "upsilon"], ["φ", "phi"], ["χ", "chi"], ["ψ", "psi"], ["ω", "omega"], ["ϡ", "sampi"],
].map(([ch, name]) => ({ ch, name, value: GREEK[ch], ...(["ϛ", "ϙ", "ϡ"].includes(ch) ? { note: "old letter, kept as a numeral" } : {}) }));

/** The 28 Arabic letters in the abjad (number) order: abjad hawwaz huttiy kalaman sa'fas qarashat thakhadh dazagh. */
export const ARABIC_LETTERS: LetterRow[] = [
  ["ا", "alif"], ["ب", "ba"], ["ج", "jim"], ["د", "dal"], ["ه", "ha"], ["و", "waw"], ["ز", "zay"], ["ح", "ḥa"], ["ط", "ṭa"],
  ["ي", "ya"], ["ك", "kaf"], ["ل", "lam"], ["م", "mim"], ["ن", "nun"], ["س", "sin"], ["ع", "ʿayn"], ["ف", "fa"], ["ص", "ṣad"],
  ["ق", "qaf"], ["ر", "ra"], ["ش", "shin"], ["ت", "ta"], ["ث", "tha"], ["خ", "kha"], ["ذ", "dhal"], ["ض", "ḍad"], ["ظ", "ẓa"], ["غ", "ghayn"],
].map(([ch, name]) => ({ ch, name, value: ARABIC[ch], ...(ARABIC_MAGHRIBI[ch] !== ARABIC[ch] ? { note: `${ARABIC_MAGHRIBI[ch]} in the western order` } : {}) }));

export const LETTERS_OF: Record<Script, LetterRow[]> = { hebrew: HEBREW_LETTERS, greek: GREEK_LETTERS, arabic: ARABIC_LETTERS };

/* ---------------- typing in Latin letters ---------------- */

/**
 * A plain Latin spelling turned into letters, by a simple published key (shown on the page), so anyone can type a name.
 * Greek maps almost one to one. Hebrew and Arabic are written mostly without vowels, so the key can only guess: short
 * vowels are dropped, a vowel that starts a word becomes aleph/alif, i and y become yod/ya, o and u become vav/waw; in
 * Arabic long vowels are written doubled (aa, ii, uu) and a doubled consonant is written once (as the shadda does).
 * The page always shows the letters it made, so they can be checked and fixed.
 */
const HEB_KEY: [string, string][] = [
  ["sh", "ש"], ["ch", "ח"], ["kh", "כ"], ["tz", "צ"], ["ts", "צ"], ["th", "ת"], ["ph", "פ"],
  ["'", "א"], ["’", "א"], ["`", "ע"], ["‘", "ע"], ["b", "ב"], ["v", "ב"], ["w", "ו"], ["g", "ג"], ["d", "ד"], ["h", "ה"], ["z", "ז"],
  ["x", "ח"], ["j", "י"], ["y", "י"], ["i", "י"], ["k", "כ"], ["c", "כ"], ["l", "ל"], ["m", "מ"], ["n", "נ"], ["s", "ס"], ["p", "פ"], ["f", "פ"],
  ["q", "ק"], ["r", "ר"], ["t", "ת"], ["o", "ו"], ["u", "ו"],
];
const HEB_FINAL: Record<string, string> = { "כ": "ך", "מ": "ם", "נ": "ן", "פ": "ף", "צ": "ץ" };
const GRK_KEY: [string, string][] = [
  ["th", "θ"], ["ph", "φ"], ["ch", "χ"], ["kh", "χ"], ["ps", "ψ"], ["rh", "ρ"],
  ["a", "α"], ["b", "β"], ["g", "γ"], ["d", "δ"], ["e", "ε"], ["ē", "η"], ["ê", "η"], ["z", "ζ"], ["i", "ι"], ["k", "κ"], ["c", "κ"], ["l", "λ"],
  ["m", "μ"], ["n", "ν"], ["x", "ξ"], ["o", "ο"], ["ō", "ω"], ["ô", "ω"], ["w", "ω"], ["p", "π"], ["r", "ρ"], ["s", "σ"], ["t", "τ"], ["u", "υ"], ["y", "υ"],
];
const ARA_KEY: [string, string][] = [
  ["aa", "ا"], ["ā", "ا"], ["ii", "ي"], ["ee", "ي"], ["ī", "ي"], ["uu", "و"], ["oo", "و"], ["ū", "و"],
  ["th", "ث"], ["kh", "خ"], ["dh", "ذ"], ["sh", "ش"], ["gh", "غ"],
  ["ḥ", "ح"], ["H", "ح"], ["ṣ", "ص"], ["S", "ص"], ["ḍ", "ض"], ["D", "ض"], ["ṭ", "ط"], ["T", "ط"], ["ẓ", "ظ"], ["Z", "ظ"],
  ["'", "ء"], ["’", "ء"], ["ʾ", "ء"], ["`", "ع"], ["‘", "ع"], ["ʿ", "ع"],
  ["b", "ب"], ["t", "ت"], ["j", "ج"], ["d", "د"], ["r", "ر"], ["z", "ز"], ["s", "س"], ["f", "ف"], ["q", "ق"], ["k", "ك"], ["l", "ل"],
  ["m", "م"], ["n", "ن"], ["h", "ه"], ["w", "و"], ["y", "ي"], ["g", "غ"], ["p", "ب"], ["v", "ف"],
];
const isVowel = (c: string | undefined) => !!c && /^[aeiouāēīōū]$/i.test(c);
const LONG_ARABIC: [RegExp, string][] = [[/^(aa|ā)/i, "ا"], [/^(ii|ee|ī)/i, "ي"], [/^(uu|oo|ū)/i, "و"]];

function fromLatinWord(word: string, script: Script): string {
  const key = script === "hebrew" ? HEB_KEY : script === "greek" ? GRK_KEY : ARA_KEY;
  // Greek and Hebrew ignore case; Arabic keeps a capital inside a word for an emphatic letter (H, S, D, T, Z), and a
  // name's first capital is just a capital
  const w = script === "arabic" ? word.charAt(0).toLowerCase() + word.slice(1) : word.toLowerCase();
  let out = "";
  let i = 0;
  // a Greek word starting with h before a vowel: the rough breathing, not a letter
  if (script === "greek" && w[0] === "h" && isVowel(w[1])) i = 1;
  while (i < w.length) {
    const rest = w.slice(i);
    if (script !== "greek" && isVowel(rest[0])) {
      if (script === "arabic") {
        const long = LONG_ARABIC.find(([re]) => re.test(rest));
        const len = long ? (rest.match(long[0])?.[0].length ?? 1) : 1;
        // a word's first vowel is carried by alif; a long vowel is written; a short one is not
        out += i === 0 ? (long && long[1] !== "ا" ? "ا" + long[1] : "ا") : long ? long[1] : "";
        i += len;
        continue;
      }
      // Hebrew: a word's first vowel is carried by aleph; inside a word i is yod, o and u are vav, a and e drop out
      out += i === 0 ? "א" : /^[iī]/i.test(rest) ? "י" : /^[oōuū]/i.test(rest) ? "ו" : "";
      i++;
      continue;
    }
    const hit = key.find(([lat]) => rest.startsWith(lat));
    if (!hit) {
      i++; // anything the key doesn't know (a hyphen, a digit) is skipped
      continue;
    }
    const [lat, ch] = hit;
    // Arabic: a doubled consonant is written once (the shadda carries the doubling)
    const doubled = script === "arabic" && lat.length === 1 && i > 0 && w[i - 1] === lat;
    if (!doubled) out += ch;
    i += lat.length;
  }
  if (script === "hebrew" && out) out = out.slice(0, -1) + (HEB_FINAL[out.slice(-1)] ?? out.slice(-1));
  if (script === "greek") out = out.replace(/σ$/, "ς");
  return out;
}

/**
 * Words people often type, with their usual spelling in each script (the key alone would guess some of them wrong:
 * Allah's two lams, the ayin in Yeshua). Keys are lower case, without spaces or hyphens.
 */
export const KNOWN_SPELLINGS: Record<Script, Record<string, string>> = {
  hebrew: {
    elohim: "אלהים", yhwh: "יהוה", yahweh: "יהוה", adonai: "אדני", chai: "חי", echad: "אחד", ahavah: "אהבה", shalom: "שלום",
    torah: "תורה", david: "דוד", moshe: "משה", moses: "משה", avraham: "אברהם", abraham: "אברהם", yisrael: "ישראל", israel: "ישראל",
    yeshua: "ישוע", eliezer: "אליעזר", adam: "אדם", chesed: "חסד", emet: "אמת", bereshit: "בראשית", messiah: "משיח", mashiach: "משיח",
    jerusalem: "ירושלם", neroncaesar: "נרון קסר", nerocaesar: "נרו קסר", shaddai: "שדי", mazaltov: "מזל טוב",
  },
  greek: {
    jesus: "Ἰησοῦς", iesous: "Ἰησοῦς", christos: "Χριστός", christ: "Χριστός", logos: "λόγος", theos: "θεός", agape: "ἀγάπη",
    lateinos: "Λατεῖνος", kyrios: "κύριος", kurios: "κύριος", sophia: "σοφία", alpha: "α", omega: "ω", ichthys: "ἰχθύς", amen: "ἀμήν",
  },
  arabic: {
    allah: "الله", muhammad: "محمد", bismillah: "بسم الله", rahman: "رحمن", rahim: "رحيم", islam: "اسلام", quran: "قرآن",
    salam: "سلام", salaam: "سلام", isa: "عيسى", musa: "موسى", ibrahim: "ابراهيم", maryam: "مريم", nur: "نور", haqq: "حق", hafez: "حافظ",
  },
};

/** A known spelling, own keys only (so "constructor" or "__proto__" from a shared link is just letters). */
function known(script: Script, key: string): string | undefined {
  const table = KNOWN_SPELLINGS[script];
  return Object.prototype.hasOwnProperty.call(table, key) ? table[key] : undefined;
}

/** Latin letters in a piece of text become the script's letters (word by word); letters already in the script stay. */
export function fromLatin(text: string, script: Script): string {
  const whole = known(script, text.trim().toLowerCase().replace(/[\s-]+/g, ""));
  if (whole) return whole;
  return text
    .split(/(\s+)/)
    .map((part) => (/[A-Za-zāēīōūêôḥṣḍṭẓ'’‘`ʾʿ]/.test(part) ? (known(script, part.toLowerCase().replace(/-/g, "")) ?? fromLatinWord(part, script)) : part))
    .join("");
}

/** True when a Latin spelling is one of the known words (the page says "the usual spelling" instead of "the key's guess"). */
export const knownSpelling = (text: string, script: Script) => !!known(script, text.trim().toLowerCase().replace(/[\s-]+/g, ""));

/** True when the text has Latin letters (so the page shows the letters the key made). */
export const hasLatin = (text: string) => /[A-Za-zāēīōūêôḥṣḍṭẓ]/.test(text);
