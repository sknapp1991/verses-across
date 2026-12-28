/**
 * KJV+ ("Original-word numbers"): the pure parts. Where each tagged word's small Strong's number goes in a verse, how
 * it is written, and the little summaries the word card shows. No DOM, no fetching: scripts/test-strongs-marks.mts.
 */
import { spans, type Tag } from "./strongs";

/** A number after a word: `at` = the character offset just after the word, `word` = the word as printed. */
export type Mark = { at: number; nums: string[]; word: string };

/** Strong's numbers in the order given, each once ("G1722", "G1722" → one). */
export const uniqNums = (nums: string[]) => nums.filter((n, i) => /^[HG]\d+$/.test(n) && nums.indexOf(n) === i);

/** The superscript as printed: just the digits ("3056"), several joined with a middle dot ("1722·746"). */
export function numLabel(nums: string[]): string {
  return uniqNums(nums)
    .map((n) => n.slice(1))
    .join("·");
}

/** "H", "G", or "HG" when a word carries both (the tint of the number). */
export function numKind(nums: string[]): "H" | "G" | "HG" | "" {
  const u = uniqNums(nums);
  const h = u.some((n) => n[0] === "H");
  const g = u.some((n) => n[0] === "G");
  return h && g ? "HG" : h ? "H" : g ? "G" : "";
}

/** "Strong’s G3056" / "Strong’s H7225 and H1254" (the button's spoken name). */
export function numsSpoken(nums: string[]): string {
  const u = uniqNums(nums);
  if (!u.length) return "";
  return `Strong’s ${u.length === 1 ? u[0] : `${u.slice(0, -1).join(", ")} and ${u[u.length - 1]}`}`;
}

/** The numbers to print in one verse: after each tagged word found in the text, in reading order. */
export function verseMarks(text: string, tags: Tag[] | undefined): Mark[] {
  if (!tags?.length) return [];
  const out: Mark[] = [];
  for (const s of spans(text, tags)) {
    const nums = uniqNums(s.nums);
    if (!nums.length) continue;
    const prev = out.length ? out[out.length - 1] : null;
    // two tags ending at the same place (rare): one number group
    if (prev && prev.at === s.end) {
      for (const n of nums) if (!prev.nums.includes(n)) prev.nums.push(n);
      continue;
    }
    out.push({ at: s.end, nums, word: text.slice(s.start, s.end) });
  }
  return out;
}

/** A verse cut into text pieces (red or not) with the marks between them: what VerseWords renders. */
export type Piece = { text: string; red: boolean } | { mark: Mark };

/**
 * Cut `text` at the red-letter ranges ([start, end), sorted) and at each mark's `at`, so a number can sit inside a red
 * passage without breaking its colour.
 */
export function versePieces(text: string, red: [number, number][], marks: Mark[]): Piece[] {
  const cuts = new Set<number>([0, text.length]);
  for (const [a, b] of red) {
    cuts.add(Math.max(0, Math.min(text.length, a)));
    cuts.add(Math.max(0, Math.min(text.length, b)));
  }
  for (const m of marks) cuts.add(Math.max(0, Math.min(text.length, m.at)));
  const at = [...cuts].sort((x, y) => x - y);
  const isRed = (i: number) => red.some(([a, b]) => a <= i && i < b);
  const byAt = new Map<number, Mark[]>();
  for (const m of marks) byAt.set(m.at, [...(byAt.get(m.at) ?? []), m]);
  const out: Piece[] = [];
  for (let k = 0; k < at.length; k++) {
    const i = at[k];
    for (const m of byAt.get(i) ?? []) out.push({ mark: m });
    const j = at[k + 1];
    if (j === undefined || j <= i) continue;
    const piece = text.slice(i, j);
    const r = isRed(i);
    const last = out.length ? out[out.length - 1] : null;
    if (last && "text" in last && last.red === r) last.text += piece;
    else out.push({ text: piece, red: r });
  }
  return out;
}

/** A short gloss for a hover tip: the definition up to its first ";" and at most ~70 characters (cut at a word). */
export function shortGloss(def: string | undefined, max = 70): string {
  if (!def) return "";
  let s = def.split(";")[0].trim().replace(/[,:]\s*$/, "");
  if (s.length > max) {
    const cut = s.lastIndexOf(" ", max);
    s = `${s.slice(0, cut > 20 ? cut : max).replace(/[,;:]$/, "")}…`;
  }
  return s;
}

/**
 * How a version renders one number in a book's tags: the words used and how often, most used first. Forms that differ
 * only by capitals count together, shown as their most common spelling.
 */
export function renderings(bookTags: Record<string, Tag[]> | null | undefined, num: string, limit = 8): { form: string; n: number }[] {
  if (!bookTags) return [];
  const counts = new Map<string, Map<string, number>>();
  for (const k of Object.keys(bookTags))
    for (const [surface, ...nums] of bookTags[k]) {
      if (!surface || !nums.includes(num)) continue;
      const key = surface.toLowerCase();
      const forms = counts.get(key) ?? new Map<string, number>();
      forms.set(surface, (forms.get(surface) ?? 0) + 1);
      counts.set(key, forms);
    }
  const out: { form: string; n: number }[] = [];
  counts.forEach((forms) => {
    let best = "";
    let bestN = -1;
    let n = 0;
    forms.forEach((c, f) => {
      n += c;
      if (c > bestN) {
        best = f;
        bestN = c;
      }
    });
    out.push({ form: best, n });
  });
  return out.sort((a, b) => b.n - a.n || (a.form < b.form ? -1 : 1)).slice(0, limit);
}

/** The Strong's numbers a derivation note names, in order, each once ("from G575 (ἀπό) and G2525" → G575, G2525). */
export function derivNums(deriv: string | undefined, self?: string): string[] {
  const out: string[] = [];
  const re = /\b([HG])0*(\d{1,4})\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(deriv ?? ""))) {
    const n = m[1] + m[2];
    if (n !== self && !out.includes(n)) out.push(n);
  }
  return out;
}

/** "G26" → "G0026" (the word-family files' keys) and back. */
export const padNum = (n: string) => n[0] + n.slice(1).padStart(4, "0");
export const unpadNum = (n: string) => n.replace(/^([HG])0*(?=\d)/, "$1");
