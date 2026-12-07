/**
 * Names in Ask AI answers that have a profile (my brother, hub 65500de8: "In the ASK Ai, can we also link to
 * character/people profiles?"). This file is only the matcher: no names, no addresses. The names, their rules and the
 * profile addresses live in profile-index.ts, which the AI window loads only after the founder check
 * (founder-gate.tsx useProfileIndex), so no public bundle carries the lab's address or the people data.
 *
 * Matching: whole words, case-sensitive, the longest name first ("Isaac Newton" before "Isaac"). A name directly
 * followed by another capitalised word is part of a longer name and is skipped ("Thomas Aquinas", "Stephen King",
 * "Jeroboam II"). Each name can carry its own rules: text that must not come just before or after it, and words in
 * the answer that rule it out (or pick another profile, like "Mara" for Naomi when Naomi is in the answer).
 * Plain string scanning, no lookbehind: old Safari (15.6) safe.
 */

export type ProfileSet = "character" | "person";
/** A profile a name can link to. `key` is unique across both sets ("character:moses", "person:plato"). */
export type ProfileTarget = { key: string; name: string; href: string; set: ProfileSet };

/** One way to read a name: the profile it opens, and when that reading holds. */
export type AliasRule = {
  key: string;
  /** text just before the name that rules this reading out (tested on up to 40 characters, anchored at the end) */
  notAfter?: RegExp;
  /** text just after the name that rules it out (tested on up to 40 characters, anchored at the start) */
  notBefore?: RegExp;
  /** words anywhere in the answer that rule it out */
  unless?: RegExp;
  /** words that must be somewhere in the answer for this reading */
  when?: RegExp;
  /** a bare surname ("Newton", "Gandhi"): not after another name-like capitalised word ("John Newton") */
  surname?: boolean;
};

export type ProfileHit = { start: number; end: number; key: string };

export type ProfileIndex = {
  targets: Record<string, ProfileTarget>;
  /** every name, with its readings (tried in order; the first that holds wins) */
  aliases: Record<string, AliasRule[]>;
  /** aliases by first character, longest first */
  buckets: Record<string, string[]>;
};

/** Letters, digits and hyphens join words; apostrophes and punctuation end them ("David's" names David). */
const WORD = /[A-Za-z0-9À-ɏḀ-ỿ_-]/;
const isWord = (c: string | undefined) => !!c && WORD.test(c);
/** Another name runs on: "Thomas Aquinas", "Jeroboam II", past bold or italic marks too ("**Thomas** Aquinas"). */
const RUNS_ON = /^[*_]*[  ]+[*_]*[A-ZÀ-Þ]/;
/**
 * For every name: not part of a longer name or a book title. Not just after "Ibn", "ben", "bar", "Rabbi" or
 * "Targum" ("Ibn Ezra", "Rabbi Ishmael", "Targum Jonathan") or a book number with no chapter ("1 Samuel", "2 Timothy",
 * "1 Enoch"); not just before "ben", "bar", "ibn" or "de" ("Moses ben Maimon", "Moses de León").
 */
const NOT_AFTER = /(\b(ibn|Ibn|ben|bar|Rabbi|Targum)|(^|[^A-Za-z0-9])(1|2|3|I|II))[*_]*[  ]+[*_]*$/;
const NOT_BEFORE = /^[*_]*[  ]+[*_]*(ben|bar|ibn|de)\b/;
/** Capitalised words that start sentences or clauses, so a surname after them is still the person. */
const STARTERS = /^(The|A|An|When|While|For|In|As|But|And|So|Then|Like|Unlike|Both|Later|Even|Yet|If|Though|Although|After|Before|Since|Because|Where|To|From|With|By|Of|On|At|That|This|Here|There|Did|Was|Is|How|Why|What|Who|Whom|Whose|Only|Also|Neither|Either|Not|Does|Do|Mr|Dr|Professor)$/;

export function buildIndex(targets: ProfileTarget[], aliases: Record<string, AliasRule[]>): ProfileIndex {
  const t: Record<string, ProfileTarget> = {};
  for (const x of targets) t[x.key] = x;
  const buckets: Record<string, string[]> = {};
  for (const a of Object.keys(aliases)) (buckets[a[0]] ??= []).push(a);
  for (const k of Object.keys(buckets)) buckets[k].sort((a, b) => b.length - a.length);
  return { targets: t, aliases, buckets };
}

function holds(r: AliasRule, text: string, start: number, end: number, ctx: string): boolean {
  if (NOT_AFTER.test(text.slice(Math.max(0, start - 40), start)) || NOT_BEFORE.test(text.slice(end, end + 40))) return false;
  if (r.when && !r.when.test(ctx)) return false;
  if (r.unless && r.unless.test(ctx)) return false;
  if (r.notAfter && r.notAfter.test(text.slice(Math.max(0, start - 40), start))) return false;
  if (r.notBefore && r.notBefore.test(text.slice(end, end + 40))) return false;
  if (r.surname) {
    const prev = /([A-Z][A-Za-zÀ-ɏ.]*)[  ]+$/.exec(text.slice(Math.max(0, start - 30), start));
    if (prev && !STARTERS.test(prev[1].replace(/\.$/, ""))) return false;
  }
  return true;
}

/**
 * Every name with a profile in `text`, in order (not yet first-mention-only). `ctx` is the whole answer, for the
 * rules that look at the rest of it; by default the text itself. `pre` / `post`: the text just around this piece in
 * its line (a bold or italic run, or the text between marked names), read by the rules but never linked, so
 * "**Thomas** Aquinas" still sees Aquinas.
 */
export function findProfiles(idx: ProfileIndex, piece: string, ctx = piece, pre = "", post = ""): ProfileHit[] {
  pre = pre.slice(-40);
  const text = pre + piece + post.slice(0, 40);
  const stop = pre.length + piece.length;
  const out: ProfileHit[] = [];
  let i = pre.length;
  while (i < stop) {
    const list = idx.buckets[text[i]];
    if (!list || isWord(text[i - 1])) {
      i++;
      continue;
    }
    let hit: ProfileHit | null = null;
    for (const a of list) {
      if (!text.startsWith(a, i)) continue;
      const end = i + a.length;
      if (end > stop || isWord(text[end])) continue;
      if (RUNS_ON.test(text.slice(end, end + 8))) continue;
      const rule = idx.aliases[a].find((r) => holds(r, text, i, end, ctx));
      if (!rule) continue;
      hit = { start: i, end, key: rule.key };
      break;
    }
    if (hit) {
      out.push({ start: hit.start - pre.length, end: hit.end - pre.length, key: hit.key });
      i = hit.end;
    } else i++;
  }
  return out;
}

/**
 * The profile a marked name ([[Wikipedia title|shown]]) means: its title read first ("Mary, mother of Jesus",
 * "Paul the Apostle"; "Title (note)" is read as "Title, note"), then the shown text; a name at the very start only.
 */
export function entityProfile(idx: ProfileIndex, title: string, shown: string, ctx = ""): string | null {
  for (const s of [title, title.replace(/ \(([^)]+)\)$/, ", $1"), shown]) {
    const h = findProfiles(idx, s, ctx || s)[0];
    if (h && h.start === 0) return h.key;
  }
  return null;
}

/** First mention only, across one answer: the profiles linked so far, in order (the answer's Profiles row). */
export type ProfileLinker = { idx: ProfileIndex; ctx: string; seen: Set<string>; order: string[] };
export const newLinker = (idx: ProfileIndex, ctx: string): ProfileLinker => ({ idx, ctx, seen: new Set(), order: [] });
/** Mark a profile linked; true the first time (link it), false after (plain text). */
export function claim(l: ProfileLinker, key: string): boolean {
  if (l.seen.has(key)) return false;
  l.seen.add(key);
  l.order.push(key);
  return true;
}
/** The hits in `text` to link: first mentions only, skipping any that overlap `taken` (verse links, word cards). */
export function firstMentions(l: ProfileLinker, text: string, taken: (a: number, b: number) => boolean = () => false, pre = "", post = ""): ProfileHit[] {
  return findProfiles(l.idx, text, l.ctx, pre, post).filter((h) => !taken(h.start, h.end) && claim(l, h.key));
}
