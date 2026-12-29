/**
 * Gutenberg's plain text writes italics as _words_. A span can run over several lines of a paragraph, and a paragraph
 * can open or close one on its own, so pairs can't be relied on: every lone underscore at the edge of a word is an
 * italics mark and is dropped. One inside a word is dropped too when it pairs with a mark at an edge ("un_necessary_",
 * "12_s._"); otherwise (x_y) it stays, as do runs (____, a blank) and one before "{" (x_{1}). A paragraph that is a
 * drawing in characters (a diagram or ruled table) is left as it is: there the underscores are the lines.
 */
export function stripItalicMarks(text: string): string {
  if (isDrawing(text)) return text;
  const word = (c: string) => /[\p{L}\p{N}]/u.test(c);
  const space = (c: string) => c === "" || /\s/.test(c);
  const marks: number[] = [];
  for (const m of text.matchAll(/_+/g)) if (m[0].length === 1 && text[m.index + 1] !== "{") marks.push(m.index);
  const at = (i: number) => text[i] ?? "";
  const inside = (i: number) => word(at(i - 1)) && word(at(i + 1));
  const opens = (i: number) => !inside(i) && !word(at(i - 1)) && !space(at(i + 1));
  const closes = (i: number) => !inside(i) && !word(at(i + 1)) && !space(at(i - 1));
  const drop = new Set(
    marks.filter((i, k) => !inside(i) || (k + 1 < marks.length && closes(marks[k + 1])) || (k > 0 && opens(marks[k - 1]))),
  );
  return drop.size ? text.split("").filter((_, i) => !drop.has(i)).join("") : text;
}

/**
 * A diagram or ruled table: a line without a letter that has a slash or bar and a single underscore touching no letter
 * or number; or (a table run into one line) two or more strokes such as |_| , \_ or _/ .
 */
export function isDrawing(text: string): boolean {
  if ((text.match(/[|\\/]_+(?=[|\\/])|\\_|_\//g)?.length ?? 0) >= 2) return true;
  return text.split("\n").some((l) => !/\p{L}/u.test(l) && /[|\\/]/.test(l) && /(^|[^\p{L}\p{N}_])_($|[^\p{L}\p{N}_])/u.test(l));
}

/**
 * Gutenberg files where an italic word ends in extra underscores ("_Pardon___,", "_must___"): books by number that
 * have no blanks, so every run of two or three stuck to the end of a word is a stray mark.
 */
const STRAY_RUNS = new Set([70, 10657, 30486, 58866]);
export function stripStrayRuns(text: string, gid: number): string {
  return STRAY_RUNS.has(gid) && !isDrawing(text) ? text.replace(/([^\s_|\\/+-])_{2,3}(?!_)/g, "$1") : text;
}

/** stripItalicMarks, then no doubled or edge spaces where a mark stood alone ("said. _ The" → "said. The"). */
export function cleanVerse(text: string, gid: number): string {
  const before = stripStrayRuns(text, gid);
  const after = stripItalicMarks(before);
  if (after === before) return before;
  // Line by line (no line ever holds only marks plus a newline that should go), so poem indents stay as they were.
  const old = before.split("\n");
  return after
    .split("\n")
    .map((line, i) => {
      if (line === old[i]) return line;
      let l = line;
      if (!old[i].includes("  ")) l = l.replace(/ {2,}/g, " ");
      if (!/^\s/.test(old[i])) l = l.replace(/^ +/, "");
      if (!/\s$/.test(old[i])) l = l.replace(/ +$/, "");
      return l.replace(/([[(]) (?=\p{L})/gu, (m, b) => (old[i].includes(`${b}_ `) ? b : m));
    })
    .join("\n");
}
