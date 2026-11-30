/**
 * Cleaning and checks for short public text that people type. The feedback form shares only SPAM_WORDS (its behaviour
 * is unchanged); everything else here is for the open groups directory (src/lib/group-listings-server.ts), whose form
 * shows the same answer before sending, and whose server checks again. Safe for client and server.
 */

/** Common spam words (the feedback form's list, moved here unchanged so both use one list). */
export const SPAM_WORDS =
  /\b(casino|viagra|cialis|porn|crypto ?(signals?|airdrop)|forex|bitcoin investment|seo (services?|agency)|backlinks?|guest post|payday loan|onlyfans|web ?design services|rank (your|on) google)\b/i;

/**
 * Control, invisible and direction-changing characters (they can hide or reorder text on someone else's screen). The
 * zero-width joiner and non-joiner are kept: emoji sequences and some scripts (Persian, Hindi) need them.
 */
const HIDDEN = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u00ad\u061c\u115f\u1160\u180e\u200b\u200e\u200f\u2028\u2029\u202a-\u202e\u2060-\u206f\u3164\ufeff\uffa0]/g;

/** Split into what a reader sees as single characters (an emoji with skin tone or a flag is one), where the browser can. */
function graphemes(s: string): string[] {
  const Seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: { granularity: string }) => { segment(s: string): Iterable<{ segment: string }> } }).Segmenter;
  if (Seg) return Array.from(new Seg(undefined, { granularity: "grapheme" }).segment(s), (x) => x.segment);
  return Array.from(s); // (older browsers: code points; an emoji is still never cut in half)
}

/**
 * Tidy typed text: look-alike forms made plain (NFKC: full-width letters, ligatures), hidden characters out, runs of
 * spaces made one, at most `max` characters as a reader sees them. `lines`: keep line breaks (at most one blank line),
 * else every line break becomes a space.
 */
export function cleanText(v: unknown, max: number, lines = false): string {
  if (typeof v !== "string") return "";
  let s = v.slice(0, max * 8).normalize("NFKC").replace(/\r\n?/g, "\n").replace(HIDDEN, "");
  s = s.replace(/(\p{M}{2})\p{M}+/gu, "$1"); // at most 2 combining marks on a letter (no towering "Zalgo" text)
  s = lines ? s.replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n") : s.replace(/\s+/g, " ");
  return graphemes(s.trim()).slice(0, max).join("").trim();
}

// The checks below are for the open groups directory only (the feedback form shares SPAM_WORDS alone).
// Before testing (not in the saved text): zero-width characters and variation selectors out, so "exa<ZWJ>mple.com" is seen.
const STRIP = /[\u200b-\u200d\u034f\ufe00-\ufe0f\u2060]/g;
/** Web endings named in the checks (plus any 2 letters after a dot that follows 2 or more letters, below). */
const ENDINGS = "com|net|org|edu|gov|io|co|me|ly|gg|ai|dev|app|link|xyz|info|biz|church|site|online|shop|club|top|live|chat|page|tv|to|us|uk|ca|de|fr|in|ru|cn|tk";
const LINKS = [
  /https?:\/\/|www\./i,
  // a dot written another way, with any ending: "example[.]com", "example (.) org", "example [dot] net"
  /[\p{L}\p{N}-]+\s*(\[\.\]|\(\.\)|\[dot\]|\(dot\))\s*\p{L}{2,}/iu,
  // a plain dot (no space) and a web ending: "example.com", "example.church"
  new RegExp(`[\\p{L}\\p{N}-]+\\.(${ENDINGS})(?![\\p{L}\\p{N}])`, "iu"),
  // an ending on its own: "example .com", ".org"
  /(^|\s)\.(com|net|org)(?![\p{L}\p{N}])/iu,
  // a country ending: 2 letters after a dot that follows 2 or more letters ("example.fr"). "a.m.", "p.m.", "e.g.", "i.e.",
  // "St. John" and "John 3.16" pass; a missing space after a full stop ("week.In") is refused, and the message says why.
  /\p{L}{2,}\.\p{L}{2}(?![\p{L}\p{N}.])/u,
  // "x dot com", "x dot app" (endings that aren't common words after "dot": "a dot in the margin" is fine)
  /[a-z0-9]\s+dot\s+(com|net|org|io|gg|xyz|info|biz|ru|cn|tk|uk|ca|de|fr|tv|ly|online|church|app|me|dev|ai|edu)\b/i,
  // a dot with spaces around it before an ending that isn't a word: "example . com", "example. com" ("the end. Come
  // back" passes: "Come" isn't "com")
  /[\p{L}\p{N}-]{2,}\s*\.\s+(com|net|org|io|gg|xyz|info|biz|edu|gov|dev|church|online)(?![\p{L}\p{N}])/iu,
  /[\p{L}\p{N}-]{2,}\s+\.\s*(com|net|org|io|gg|xyz|info|biz|edu|gov|dev|church|online)(?![\p{L}\p{N}])/iu,
  // an email, also as "name [at] host"
  /([a-z0-9._%+-]+\s*(@|\[at\]|\(at\))\s*[\p{L}\p{N}-]+(\.[\p{L}\p{N}-]+)+)/iu,
  // an @handle: a letter first ("Sundays @7pm" is a time)
  /(^|[^a-z0-9._%+-])@[a-z][a-z0-9_.]+/i,
];
/**
 * A phone number: 9 or more digits, maybe with spaces, dashes or dots between them; but not a list of short numbers
 * with spaces ("Psalms 119 120 121"), and dates and times ("2026-11-30", "19.00-20.30") have only 8.
 */
function looksLikePhone(text: string) {
  // dates out first ("Starts 2026-12-01 19:00", "07.12.2026 19.00"): a date next to a time isn't a phone number
  const t = text.replace(/\b\d{4}-\d{1,2}-\d{1,2}\b/g, " x ").replace(/\b\d{1,2}[.-]\d{1,2}[.-]\d{2,4}\b/g, " x ");
  for (const m of t.matchAll(/\d(?:[\s.-]?\d){8,}/g)) {
    const run = m[0];
    if (/\s/.test(run) && !/[.-]/.test(run) && run.split(/\s+/).every((g) => g.length <= 3)) continue;
    return true;
  }
  return false;
}
export const hasLinkOrEmail = (s: string) => {
  const t = s.normalize("NFKC").replace(STRIP, "");
  return LINKS.some((re) => re.test(t)) || looksLikePhone(t);
};

/**
 * The spam words for listings: the feedback list without "porn", which a listing may name honestly (an accountability
 * group for porn addiction). The feedback form keeps SPAM_WORDS, unchanged.
 */
export const LISTING_SPAM_WORDS =
  /\b(casino|viagra|cialis|crypto ?(signals?|airdrop)|forex|bitcoin investment|seo (services?|agency)|backlinks?|guest post|payday loan|onlyfans|web ?design services|rank (your|on) google)\b/i;

/** Why this short public text can't be used, in plain words; or null when it's fine. */
export function publicTextProblem(s: string, what: string): string | null {
  const t = s.normalize("NFKC");
  if (hasLinkOrEmail(t)) return `Please leave web addresses, emails, @handles and phone numbers out of the ${what} (and put a space after full stops).`;
  if (LISTING_SPAM_WORDS.test(t)) return `The ${what} looks like an advert. Please describe the group.`;
  return null;
}
