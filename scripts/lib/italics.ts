/**
 * Gutenberg's plain text writes italics as _words_. A span can run over several lines of a paragraph, and a paragraph
 * can open or close one on its own, so pairs can't be relied on: every lone underscore at the edge of a word is an
 * italics mark and is dropped. One inside a word is dropped too when it pairs with a mark at an edge ("un_necessary_",
 * "12_s._"); otherwise (x_y) it stays, as do runs (____, a blank) and one before "{" (x_{1}).
 */
export function stripItalicMarks(text: string): string {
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
