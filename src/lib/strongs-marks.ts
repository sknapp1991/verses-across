/**
 * KJV+ ("Original-word numbers"): the pure parts. Where each tagged word's small Strong's number goes in a verse, how
 * it is written, and the little summaries the word card shows. No DOM, no fetching: scripts/test-strongs-marks.mts.
 */
import { BETA_VERSIONS, KX, spans, TAGGED, type Tag } from "./strongs";
import { t as tEn, type Translate } from "@/i18n";

/** A number after a word: `at` = the character offset just after the word, `word` = the word as printed. */
export type Mark = { at: number; nums: string[]; word: string };

/**
 * Word numbers in the order given, each once ("G1722", "G1722" → one): Strong's ("G3056", "H430"), STEPBible's extended
 * Greek ("G20001") and our own ids for words neither has ("VA-G0012", lib/strongs.ts AI_LINKED).
 */
export const uniqNums = (nums: string[]) => nums.filter((n, i) => (/^(?:[HG]|VA-[A-Z](?:[A-Z]{2})?)\d+$/.test(n) || KX.test(n)) && nums.indexOf(n) === i);

/** The superscript as printed: just the digits ("3056"), several joined with a middle dot ("1722·746"); ours as "va12". */
export function numLabel(nums: string[]): string {
  const u = uniqNums(nums);
  const out = u.map((n) => (n.startsWith("VA-") ? `va${Number(n.replace(/^VA-[A-Z]+/, ""))}` : KX.test(n) ? kxLabel(n) : n.slice(1)));
  // Arabic (right to left): each number isolated left to right (U+2066 ... U+2069, the string form of <bdi dir="ltr">),
  // so in the verse's right-to-left line the numbers run right to left too and the prefix's number (wa-, bi-) sits
  // nearest its word; the label is drawn by CSS from data-n, so it can't hold elements
  if (u.length > 1 && u.every((n) => n.startsWith("VA-ARA"))) return out.map((x) => `\u2066${x}\u2069`).join("·");
  return out.join("·");
}

/**
 * Where a beta text carries numbers so far, when that is only part of the book: "surahs 78–114", "chapters 1–6, 8",
 * "surah 112"; null when every chapter (1..total) has them. chs: the tagged chapters, unit and total from BETA_RECORDS.
 */
export function numberedSoFar(chs: number[], unit = "chapter", total?: number): string | null {
  const list = [...new Set(chs)].filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
  if (!list.length || (total && list.length === total && list[0] === 1 && list[list.length - 1] === total)) return null;
  const runs: string[] = [];
  for (let i = 0; i < list.length; ) {
    let j = i;
    while (j + 1 < list.length && list[j + 1] === list[j] + 1) j++;
    runs.push(j > i ? `${list[i]}–${list[j]}` : `${list[i]}`);
    i = j + 1;
  }
  return `${unit}${list.length > 1 ? "s" : ""} ${runs.join(", ")}`;
}

/** A Kangxi place as printed: page without its zeros, the two-digit position, "v" for a virtual one ("1262.06", "669.10v"). */
export function kxLabel(n: string): string {
  const m = KX.exec(n);
  return m ? `${Number(m[1])}.${m[2]}${m[3] === "1" ? "v" : ""}` : n;
}

/** "H", "G", or "HG" when a word carries both (the tint of the number). */
export function numKind(nums: string[]): "H" | "G" | "HG" | "" {
  const u = uniqNums(nums);
  const h = u.some((n) => n[0] === "H" || n.startsWith("VA-H"));
  const g = u.some((n) => n[0] === "G" || n.startsWith("VA-G"));
  return h && g ? "HG" : h ? "H" : g ? "G" : "";
}

/** "Strong’s G3056" / "Strong’s H7225 and H1254" (the button's spoken name). */
export function numsSpoken(nums: string[]): string {
  const u = uniqNums(nums);
  if (!u.length) return "";
  // (our own ids are not Strong's: "word number VA-SAN0005")
  const name = u.every((n) => n.startsWith("VA-")) ? "Word number" : u.every((n) => KX.test(n)) ? "Kangxi number" : "Strong’s";
  return `${name} ${u.length === 1 ? u[0] : `${u.slice(0, -1).join(", ")} and ${u[u.length - 1]}`}`;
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

/* ---------- the switch (Dec 28: the "#" in a column's header, the Aa Text panel, ?nums=) ---------- */

/** Whether a column's header gets the "#" switch: only Bibles whose words carry numbers (lib/strongs.ts TAGGED). */
export const numsButtonFor = (versionId: string) => TAGGED.has(versionId) || BETA_VERSIONS.has(versionId);

/** Any of these (shown) versions carries numbers: the Aa panel's switch then says nothing more. */
export const anyTagged = (versions: string[]) => versions.some((v) => TAGGED.has(v) || BETA_VERSIONS.has(v));

/** The verses ("2:13") of a book's tags where this number is used, in reading order (the word card's "Also in"). */
export function placesOf(tags: Record<string, Tag[]> | null | undefined, num: string): string[] {
  if (!tags) return [];
  const out = Object.keys(tags).filter((k) => tags[k].some(([, ...ns]) => ns.includes(num)));
  const n = (k: string) => k.split(":").map(Number);
  return out.sort((a, b) => n(a)[0] - n(b)[0] || n(a)[1] - n(b)[1]);
}
/**
 * The card's list of places, and what they are: chapters ("1", "4") when every chapter of the book's tags is one verse
 * (the Tao Te Ching: each chapter is shown whole), else verses ("2:9", "2:10").
 */
export function placesShown(tags: Record<string, Tag[]> | null | undefined, places: string[]): { list: string[]; unit: "chapter" | "verse" } {
  const keys = Object.keys(tags ?? {});
  const chapters = keys.length > 0 && keys.every((k) => k.endsWith(":1"));
  return chapters ? { list: [...new Set(places.map((p) => p.split(":")[0]))], unit: "chapter" } : { list: places, unit: "verse" };
}

/** The one name of the switch everywhere ("#" in a header, the Aa panel, Settings); aria-pressed says on or off. */
export const NUMS_NAME = "Original-word numbers";
/** NUMS_NAME in the interface language (i18n: nums.name; English is NUMS_NAME). */
export const numsName = (t: Translate = tEn) => t("nums.name");
/** The "#" switch's hover tip, for the state it is in now (its accessible name stays NUMS_NAME). */
export const numsButtonLabel = (on: boolean, t: Translate = tEn) => t(on ? "nums.hide" : "nums.show");

/** "a", "a and b", "a, b and c" (the "and" in the interface language). */
const andList = (xs: string[], t: Translate = tEn) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")}${t("nums.and")}${xs[xs.length - 1]}` : xs.join(""));

/**
 * The tagged Bibles in words, from lib/strongs.ts TAGGED (so the hints never fall behind it): English ones by name,
 * other languages' Bibles by language, the Greek and Hebrew originals last. "the KJV, WEB, ASV, BBE, French, Spanish
 * and German Bibles and the Greek and Hebrew".
 */
export function taggedPhrase(list: { abbr: string; lang: string; langName: string; origName?: string }[], t: Translate = tEn): string {
  // (`langName`: the name for a Bible in that language, `origName` for the Greek and Hebrew themselves: in English both
  // are the language's name; another interface language can need two forms, "la Biblia francesa", "en griego")
  const en = list.filter((v) => v.lang === "en").map((v) => v.abbr);
  const other = [...new Set(list.filter((v) => v.lang !== "en" && v.lang !== "el" && v.lang !== "he").map((v) => v.langName))];
  const orig = [...new Set(list.filter((v) => v.lang === "el" || v.lang === "he").map((v) => v.origName ?? v.langName))];
  const bibles = andList([...en, ...other], t);
  const head = bibles ? t(en.length + other.length > 1 ? "nums.bibles.other" : "nums.bibles.one", { list: bibles }) : "";
  const tail = orig.length ? t("nums.orig", { list: andList(orig, t) }) : "";
  return head && tail ? t("nums.both", { head, tail }) : head || tail;
}

/**
 * What ?nums= in a query asks for: true (?nums=1) show the numbers, false (?nums=0) hide them, null no say. Unlike
 * ?mood= (lib/book-mood-flag.ts, remembered on the device), it is for this visit only (the tab's sessionStorage): an
 * outreach link must not change a reader's saved, synced setting. A tap on "#" or a switch is a real choice and saves.
 * (A duplicated tab copies sessionStorage, so it keeps the visit's choice too: fine, it is the same visit.)
 */
export function numsAsked(search: string): boolean | null {
  const m = /[?&]nums=([01])(?:&|$)/.exec(search);
  return m ? m[1] === "1" : null;
}

/** Whether the numbers show: this visit's ?nums= when there was one, else the saved setting. */
export const numsShown = (saved: boolean, visit: boolean | null) => (visit === null ? saved : visit);

/**
 * One step of the numbers' state: what shows, and what to do about it. In: the address's ?nums= (`param`, numsAsked),
 * this visit's stored choice (`stored`, sessionStorage's raw value), the saved setting, and a tap on a switch if this
 * step is one. Out: `shown`; `store` the new visit value ("1" / "0", null = clear it, undefined = leave it); `save` the
 * setting to save (only after a tap); `strip` true = take nums= out of the address now (so a reload or Back can't
 * apply the link again over a later tap).
 *  - a tap: a real choice; it saves, and the visit's choice is cleared;
 *  - else ?nums= in the address: this visit only, nothing saved, and the address loses it;
 *  - else: this visit's choice if there is one, else the saved setting.
 */
export type NumsStep = { shown: boolean; store: "1" | "0" | null | undefined; save: boolean | undefined; strip: boolean };
export function numsStep(i: { param: boolean | null; stored: string | null; saved: boolean; tap?: boolean }): NumsStep {
  if (i.tap !== undefined) return { shown: i.tap, store: null, save: i.tap, strip: false };
  if (i.param !== null) return { shown: i.param, store: i.param ? "1" : "0", save: undefined, strip: true };
  return { shown: numsShown(i.saved, visitFromStore(i.stored)), store: undefined, save: undefined, strip: false };
}

/** The query without nums= (the other parameters in their order; "" when nothing is left). */
export function withoutNums(search: string): string {
  const q = search
    .replace(/^\?/, "")
    .split("&")
    .filter((p) => p && !/^nums=/.test(p))
    .join("&");
  return q ? `?${q}` : "";
}

/** This visit's choice as kept in sessionStorage ("1" / "0"), anything else none. */
export const visitFromStore = (raw: string | null): boolean | null => (raw === "1" ? true : raw === "0" ? false : null);
