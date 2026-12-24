/**
 * The search synopsis on the Articles landing (my brother, hub e81cf735: "I type in love, i have 4 tiles pop up. If i
 * hover over each respective tile, have it tell me in a quick synopsis how love is in that article"): the sentence of
 * the article that holds the words searched, with them marked. From the article's own text, never AI.
 *
 * The text: public/articles/text/<slug>.txt, the article's fullest depth as plain text (one paragraph a line; headings
 * and the Sources list left out), written by scripts/build-articles.mts (and scripts/build-article-text.mts on its own).
 * A few KB each, fetched only when a card is pointed at, focused or (on a touch screen) scrolled into view, once per
 * article per visit. Until it comes (or if it can't), the card's own summary gives the sentence.
 * Safari 15.6 safe: no lookbehind, no Array.at, no structuredClone.
 */

/** "Holy" vs "holý": lower case, accents off (as articles-browse.ts filterArticles matches). One char at a time. */
const foldChar = (c: string) => c.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** A string with case and accents folded (as the search's words are). */
export const foldText = foldChar;

/** The search's words as the landing's filter takes them (lower case, accents off; no empty ones). */
export const snippetTerms = (q: string) => [...new Set(foldChar(q.trim()).split(/\s+/).filter(Boolean))];

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", "#39": "'", nbsp: " " };
const decode = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    const k = e.toLowerCase();
    if (k in ENTITIES) return ENTITIES[k];
    if (k.startsWith("#x")) return String.fromCodePoint(parseInt(k.slice(2), 16));
    if (k.startsWith("#")) return String.fromCodePoint(Number(k.slice(1)));
    return m;
  });

/**
 * An article depth's HTML as plain text: one paragraph (or quotation, or list item) a line. Headings, figures and
 * their captions are left out (they aren't sentences); so is a line that only points elsewhere ("Read the book…").
 */
export function articlePlainText(html: string): string {
  const body = html
    .replace(/<(h[1-6]|figure|figcaption|script|style)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/(p|li|blockquote|div|tr)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "");
  return decode(body)
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length > 24 && !/^(Read the book itself|Read it free|Sources?:)/i.test(l))
    .join("\n");
}

/** An article's text file: its fullest depth (Extensive, else Medium, else Short) as plain text. */
export function articleTextFile(a: { tiers: Partial<Record<"short" | "medium" | "long", { html: string } | undefined>> }): string {
  const t = a.tiers.long ?? a.tiers.medium ?? a.tiers.short;
  return t ? `${articlePlainText(t.html)}\n` : "";
}

/** The sentences of a text (no lookbehind: a sentence is its words up to . ! ? and any closing quote or bracket). */
export function sentences(text: string): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    const m = para.match(/[^.!?]+(?:[.!?]+["'\u201d\u2019)\]]*|$)/g) ?? [];
    // (an initial or "e.g." isn't an end: a piece that starts in lower case joins the one before)
    for (const raw of m) {
      let s = raw.trim();
      // a reference left over from the sentence before ("… (Matthew 7:16) In the New Testament …") goes back to it
      const ref = /^\([^()]{1,60}\)\s*/.exec(s);
      if (ref && out.length) {
        out[out.length - 1] += ` ${ref[0].trim()}`;
        s = s.slice(ref[0].length);
      }
      if (!s) continue;
      if (out.length && /^[a-z0-9(,;]/.test(s) && /\b(?:[A-Z]|e\.g|i\.e|cf|vs|St|Dr|Mr|Mrs|ch|v|vv|no|p)\.$/.test(out[out.length - 1])) out[out.length - 1] += ` ${s}`;
      else out.push(s);
    }
  }
  return out;
}

export type SnippetPart = { t: string; hit: boolean };
const LETTER = /[\p{L}\p{N}\p{M}]/u;
export type Snippet = { parts: SnippetPart[]; terms: number };

/**
 * Where the terms fall in a sentence: [start, end) ranges in the original text, matched with case and accents folded.
 * `wordStart`: only where a word begins ("love" in "loved", "beloved" no); otherwise anywhere ("beloved" too).
 */
function hits(s: string, terms: string[], wordStart: boolean): [number, number][] {
  // the folded text, and where each of its characters came from
  let folded = "";
  const from: number[] = [];
  for (let i = 0; i < s.length; i++) {
    const f = foldChar(s[i]);
    for (let k = 0; k < f.length; k++) {
      folded += f[k];
      from.push(i);
    }
  }
  from.push(s.length);
  const out: [number, number][] = [];
  for (const t of terms) {
    let at = folded.indexOf(t);
    while (at >= 0) {
      const before = at > 0 ? folded[at - 1] : " ";
      if (!wordStart || !LETTER.test(before)) {
        // the whole word it is in is marked ("loved", "beloved"), not only the letters typed
        let x = from[at];
        let y = from[at + t.length - 1] + 1;
        while (x > 0 && LETTER.test(s[x - 1])) x--;
        while (y < s.length && LETTER.test(s[y])) y++;
        out.push([x, y]);
      }
      at = folded.indexOf(t, at + 1);
    }
  }
  // in order, overlaps merged
  out.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const r of out) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([r[0], r[1]]);
  }
  return merged;
}

/** A term as a word of its own or with a plain ending ("love", "loves", "loved"; not "lovely"). */
const wholeWord = (s: string, t: string) =>
  hits(s, [t], true).some(([x, y]) => /^(?:|s|es|d|ed)$/.test(foldWord(s.slice(x, y)).slice(t.length)));
const foldWord = (w: string) => Array.from(w, foldChar).join("");

/** How well a sentence holds the terms: 3 a whole word, 2 the start of a word, 1 anywhere; added up. */
function score(s: string, terms: string[]) {
  let n = 0;
  for (const t of terms) {
    if (wholeWord(s, t)) n += 3;
    else if (hits(s, [t], true).length) n += 2;
    else if (hits(s, [t], false).length) n += 1;
  }
  return n;
}

/**
 * The best sentence of `text` for the terms (the one holding most of them, whole words first, then word starts; the earliest of equals),
 * cut to about `max` characters around its first match, the matches marked. null when no sentence holds any term.
 */
export function snippetFor(text: string, terms: string[], max = 230): Snippet | null {
  if (!terms.length || !text) return null;
  let best = "";
  let bestScore = 0;
  for (const s of sentences(text)) {
    if (s.length < 20) continue;
    const n = score(s, terms);
    if (n > bestScore) {
      best = s;
      bestScore = n;
      if (n === terms.length * 3) break;
    }
  }
  if (!bestScore) return null;
  let s = best;
  let ranges = hits(s, terms, true);
  if (!ranges.length) ranges = hits(s, terms, false);
  // a long sentence: a window around its first match, cut at spaces, "…" where cut
  if (s.length > max) {
    const first = ranges[0]?.[0] ?? 0;
    let a = Math.max(0, first - Math.round(max * 0.35));
    if (a > 0) a = s.indexOf(" ", a) + 1 || a;
    let b = Math.min(s.length, a + max);
    if (b < s.length) b = s.lastIndexOf(" ", b) > a ? s.lastIndexOf(" ", b) : b;
    const pre = a > 0 ? "\u2026" : "";
    const post = b < s.length ? "\u2026" : "";
    s = pre + s.slice(a, b).trim() + post;
    ranges = hits(s, terms, true);
    if (!ranges.length) ranges = hits(s, terms, false);
  }
  const parts: SnippetPart[] = [];
  let at = 0;
  for (const [x, y] of ranges) {
    if (x > at) parts.push({ t: s.slice(at, x), hit: false });
    parts.push({ t: s.slice(x, y), hit: true });
    at = y;
  }
  if (at < s.length) parts.push({ t: s.slice(at), hit: false });
  return { parts, terms: terms.filter((t) => hits(s, [t], false).length).length };
}

/** The address of an article's plain text. */
export const articleTextHref = (slug: string) => `/articles/text/${slug}.txt`;

const texts = new Map<string, Promise<string>>();
/** An article's plain text, fetched once per visit (a failed fetch is tried again next time; "" meanwhile). */
export function loadArticleText(slug: string): Promise<string> {
  let p = texts.get(slug);
  if (!p) {
    p = fetch(articleTextHref(slug))
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .catch(() => {
        texts.delete(slug);
        return "";
      });
    texts.set(slug, p);
  }
  return p;
}
