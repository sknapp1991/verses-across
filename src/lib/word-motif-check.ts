/**
 * Word journeys V2, "Across traditions": the checks shared by scripts/build-word-motifs.mts and
 * scripts/test-word-journeys.mts (plain functions, no data). Matching only: the texts shown are never changed, except
 * that a quote may be a marked part of a verse, and the Pali Dhammapada's story headings (a first word ending in
 * "-vatthu", fused into the verse by the import) are left out of a quote.
 */

/** Arabic without vowel marks and Qur'anic signs, alef forms as plain alef. */
export const bare = (s: string) =>
  s
    .normalize("NFC")
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[\u0671\u0622\u0623\u0625]/g, "\u0627");

/**
 * A Greek verse's words as match keys: accents and breathings removed, lower case, final sigma as sigma, and an "h"
 * in front of a word that starts with a rough breathing (so ὁδός "road" is "hοδοσ" but ὀδούς "tooth" is "οδουσ").
 */
export function greekKeys(s: string): string[] {
  return s
    .split(/[^\p{L}\p{M}]+/u)
    .filter(Boolean)
    .map((w) => {
      const d = w.normalize("NFD").toLowerCase();
      const rough = /^\p{L}\u0314/u.test(d) || /^\u0314/.test(d);
      return (rough ? "h" : "") + d.replace(/\p{M}/gu, "").replace(/ς/g, "σ");
    });
}
/** Does a Greek verse have a word of the family: a key starting with a stem and not with an excluded start? */
export function stemHit(greek: string, stems: string[], not: string[] = []): boolean {
  return greekKeys(greek).some((k) => {
    const plainK = k[0] === "h" ? k.slice(1) : k;
    const hit = stems.some((s) => (s[0] === "h" ? k.startsWith(s) : plainK.startsWith(s)));
    return hit && !not.some((n) => plainK.startsWith(n));
  });
}

/** The Pali Dhammapada's verse text without the story heading the import fused in front ("Sambahulabhikkhuvatthu …"). */
export const withoutHeading = (work: string, version: string, t: string) => (work === "dhammapada" && version === "pli" ? t.replace(/^\S+vatthu\s+/, "") : t);

/**
 * The forms of a word as a verse writes them: the whole words (punctuation trimmed) whose bare letters match, or, for
 * Chinese, the matching characters themselves.
 */
export function formsIn(text: string, match: string, lang: string): string[] {
  const re = new RegExp(match, "iu");
  const out: string[] = [];
  if (lang === "zh") {
    const g = new RegExp(match, "giu");
    let m: RegExpExecArray | null;
    while ((m = g.exec(text))) if (out.indexOf(m[0]) < 0) out.push(m[0]);
    return out;
  }
  for (const tok of text.split(/\s+/)) {
    const w = tok.replace(/^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu, "");
    if (w && re.test(bare(w)) && out.indexOf(w) < 0) out.push(w);
  }
  return out;
}

/** A word without marks (accents, vowel points, cantillation), lower case, final sigma as sigma: for lining up forms. */
const plainWord = (w: string) =>
  w
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/ς/g, "σ");
/**
 * The words of a Hebrew or Greek verse that a concordance form stands for, as the quoted text writes them: the same
 * letters (marks ignored), or else the same first four letters (the Textus Receptus and STEP's Greek sometimes differ
 * in an ending, ἔλεον / ἔλεος). Empty when nothing lines up.
 */
export function quoteForms(text: string, conc: string[]): string[] {
  const toks = text
    .split(/[\s\u05BE]+/)
    .map((t) => t.replace(/^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu, "").replace(/[\u05C0\u05C3]+$/, ""))
    .filter(Boolean);
  const out: string[] = [];
  for (const f of conc) {
    const k = plainWord(f.replace(/\u05BE/g, ""));
    const hit = toks.find((t) => plainWord(t) === k) ?? (k.length >= 4 ? toks.find((t) => plainWord(t).slice(0, 4) === k.slice(0, 4)) : undefined);
    if (hit && out.indexOf(hit) < 0) out.push(hit);
  }
  return out;
}
