/**
 * The KJV-usage stop-word rule shared by scripts/build-strongs.ts (eBible's English tags) and
 * scripts/build-bsb-strongs.ts (the Berean tables): a tag on an English function word is kept only when that word is
 * the head word of an item in the Strong's entry's KJV-usage list.
 */

/** English function words whose tags are often phrase-level spill-over in the machine-aligned editions. */
export const STOP_WORDS = ["the", "a", "an", "of", "and", "to", "in", "that", "for", "on", "with", "by", "at", "from", "as", "but", "or", "unto", "upon", "into"];

/** Split on , and ; outside brackets: "to (be, the end, -ward), of" → ["to (be, the end, -ward)", " of"]. */
export function splitTopLevel(s: string) {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of s) {
    if (ch === "(" || ch === "[") depth = 1; // no nesting: Strong's lists have stray "((" / unbalanced brackets
    else if ((ch === ")" || ch === "]") && depth > 0) depth--;
    if ((ch === "," || ch === ";") && depth === 0) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

const headSet = new Map<string, Set<string>>();
/** Archaic and plain forms of the same preposition count as one. */
const SAME_WORD: Record<string, string> = { an: "a", unto: "to", upon: "on", into: "in" };
export const canon = (w: string) => SAME_WORD[w] ?? w;

/**
 * Head words of the entry's KJV-usage list ("kjv", Strong's list of every KJV rendering): for each comma/semicolon
 * item, minus Strong's marks (X, +), the first word outside brackets, every alternative inside brackets, and the
 * hyphen joins Strong uses for compounds. Words inside multi-word renderings ("to the intent that") do not count.
 *   G1519 "in (among, at, unto, -so much that, -to), to the intent that" → in, among, at, unto, into, to   (not "the")
 *   G1722 "(here-)in(-to, -wardly)" → in, herein, into, inwardly      H5921 "(up-) on" → on, upon      G1520 "a(-n" → a, an
 *   H853 "(as such unrepresented in English)" → nothing (a wholly bracketed note)
 * Returned words are canonical (SAME_WORD).
 */
export function usageHeads(num: string, lex: Record<string, { kjv?: string } | undefined>) {
  let s = headSet.get(num);
  if (!s) {
    s = new Set();
    for (const raw of splitTopLevel((lex[num]?.kjv ?? "").toLowerCase().replace(/[.\s]+$/, ""))) {
      const item = raw.replace(/(^|\s)[x+](?=\s)/g, " ").replace(/\[idiom\]/g, "").trim();
      const groups = [...item.matchAll(/[([]([^)\]]*)[)\]]?/g)].map((m) => ({ text: m[1], at: m.index }));
      const base = item.replace(/[([][^)\]]*[)\]]?/g, (g) => " ".repeat(g.length)).replace(/[()[\]]/g, " ");
      const hm = /[a-z]+/.exec(base);
      if (!hm) continue; // a wholly bracketed note
      const head = hm[0];
      s.add(canon(head));
      for (const g of groups)
        for (const alt of g.text.split(",").map((a) => a.trim())) {
          // single words only: "to (be, the end, -ward)" means "to the end", which must not admit "the"
          const w = /^-?([a-z]+)-?$/.exec(alt.replace(/[()[\]]/g, ""))?.[1];
          if (!w) continue;
          if (alt.endsWith("-")) s.add(canon(w + head)); // (up-)on → upon
          else if (g.at < hm.index) continue; // "(the) whole": an optional word before the rendering, not a rendering
          else if (alt.startsWith("-")) s.add(canon(head + w)); // in(-to) → into
          else s.add(canon(w)); // in (among, at, unto) → among, at, unto
        }
    }
    headSet.set(num, s);
  }
  return s;
}
