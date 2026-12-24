/**
 * Pop culture Bible's own pages, one per saying (docs/recs-study-lab-dec23.md #1, my brother's "lets do it", Dec 23):
 * /pop-culture-bible/<id> for the everyday sayings and the "Did you know?" sayings people think are in the Bible, the
 * ones people search for word for word ("is 'God helps those who help themselves' in the Bible?"). Built ahead of time
 * (src/app/pop-culture-bible/[id]/page.tsx), listed in the sitemap's "lab" part (src/lib/sitemap-parts.ts).
 *
 * Plain data, no Next.js imports: the sitemap and scripts/test-lab-deep-links.mts read it too.
 */
import { POP_SECTIONS, type PopItem } from "./pop-culture";

/** The sections that get a page per item: sayings, and the sayings that aren't (quite) in the Bible. */
export const POP_PAGE_SECTIONS = ["sayings", "facts"] as const;

export type PopPage = { item: PopItem; section: (typeof POP_PAGE_SECTIONS)[number] };

export const POP_PAGES: PopPage[] = POP_SECTIONS.filter((s) => (POP_PAGE_SECTIONS as readonly string[]).includes(s.id)).flatMap((s) =>
  s.items.map((item) => ({ item, section: s.id as PopPage["section"] })),
);

export const popPagePath = (id: string) => `/pop-culture-bible/${id}`;
export const popPage = (id: string) => POP_PAGES.find((p) => p.item.id === id);

/** The saying as asked: "Is “A drop in the bucket” in the Bible?"; a "Did you know?" item is already a statement. */
export function popPageTitle(p: PopPage): string {
  if (p.section === "facts") return p.item.title.replace(/"([^"]+)"/g, "\u201c$1\u201d");
  const t = p.item.title.replace(/[.]$/, "");
  return `Is \u201c${t}\u201d in the Bible?`;
}

/** One or two sentences for search results: where it comes from, then the page's note (cut at a word, ~170 chars). */
export function popPageDescription(p: PopPage): string {
  const where = p.item.refs.length ? `${p.section === "facts" ? "Compare" : "From"} ${p.item.refs.map((r) => r.label).join(" and ")}. ` : "";
  const text = `${where}${p.item.note}`;
  if (text.length <= 170) return text;
  const cut = text.slice(0, 167);
  return `${cut.slice(0, cut.lastIndexOf(" "))}\u2026`;
}

/** Neighbours for "More sayings": the next few in the same section, wrapping round. */
export function popNeighbours(p: PopPage, n = 4): PopPage[] {
  const same = POP_PAGES.filter((x) => x.section === p.section);
  const i = same.findIndex((x) => x.item.id === p.item.id);
  const out: PopPage[] = [];
  for (let k = 1; k < same.length && out.length < n; k++) out.push(same[(i + k) % same.length]);
  return out;
}

/**
 * The plain answer each page opens with (Fable's note, Dec 23): "Yes" with the verse only for a saying the KJV has in
 * those words (scripts/test-lab-deep-links.mts checks every "Yes" against the KJV text itself); "Close" where the KJV's
 * words differ a little (CLOSE) or the idea and its key words are there in other words (OTHER_WORDS); and a short
 * honest line where the story is there but the phrase isn't, or the saying isn't in the Bible at all. Every item has
 * one. (A tablet reader's test, Dec 23, caught "Yes" on "turn the other cheek" and "reap what you sow".)
 */
const CLOSE = new Set([
  "drop-bucket", "skin-teeth", "extra-mile", "nothing-new", "house-divided", "fly-ointment", "apple-eye", "leopard-spots", "wits-end",
  "double-edged", "sweat-brow", "thorn-flesh", "mighty-fallen", "babes", "straight-narrow",
  "blind-blind", // "if the blind lead the blind"
  "signs-times", // "the signs of the times"
  "own-heart", // "a man after his own heart"
  "willing-weak", // "the spirit indeed is willing"
  "eleventh-hour", // "about the eleventh hour"
]);
const OTHER_WORDS = new Set([
  "writing-wall", // a hand "wrote ... upon the plaister of the wall"; "this is the writing that was written"
  "other-cheek", // "smite thee on thy right cheek, turn to him the other also"
  "wolf-sheep", // "in sheep's clothing, but inwardly they are ravening wolves"
  "feet-clay", // "his feet part of iron and part of clay"
  "reap-sow", // "whatsoever a man soweth, that shall he also reap"
]);
const ANSWERS: Record<string, string> = {
  "forbidden-fruit": "The idea, not the phrase: Genesis 2:17.",
  "good-samaritan": "The story, not the word \u201cgood\u201d: Luke 10:30-37.",
  prodigal: "The story, not the word \u201cprodigal\u201d: Luke 15:11-32.",
  "god-helps": "No. It isn\u2019t in the Bible.",
  cleanliness: "No. It isn\u2019t in the Bible.",
  "spare-rod": "Not in those words. Proverbs 13:24 says something close.",
  "money-root": "Not quite. 1 Timothy 6:10 says \u201cthe love of money\u201d.",
  "pride-fall": "Not quite. Proverbs 16:18 says it in two lines.",
  "lion-lamb": "Not quite. Isaiah 11:6 has the wolf with the lamb.",
  "no-apple": "No. Genesis 3:6 just says \u201cthe fruit\u201d.",
  "three-kings": "No. Matthew 2:11 names three gifts, not three visitors.",
  "great-fish": "Both: a great fish in Jonah 1:17, a \u201cwhale\u201d in the KJV of Matthew 12:40.",
  "this-too": "No. It isn\u2019t in the Bible.",
};
export function popAnswer(p: PopPage): string {
  const own = ANSWERS[p.item.id];
  if (own) return own;
  if (p.section !== "sayings" || !p.item.refs.length) return "";
  const where = p.item.refs[0].label;
  if (CLOSE.has(p.item.id)) return `Close: ${where}, in slightly different words.`;
  if (OTHER_WORDS.has(p.item.id)) return `Close: ${where}, in other words.`;
  return `Yes: ${where}.`;
}
