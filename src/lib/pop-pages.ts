/**
 * Pop culture Bible's own pages, one per item (docs/recs-study-lab-dec23.md #1, my brother's "lets do it", Dec 23):
 * /pop-culture-bible/<id> for the everyday sayings and the "Did you know?" sayings people think are in the Bible, the
 * ones people search for word for word ("is 'God helps those who help themselves' in the Bible?"). Since the second
 * version (hub e9c34341, docs/pop-culture-v2.md) every item has one: Beyond the Bible ("Did Gandhi say ...?"), and the
 * films, books and songs ("Where does the title 'East of Eden' come from?"). Built ahead of time
 * (src/app/pop-culture-bible/[id]/page.tsx), listed in the sitemap's "lab" part (src/lib/sitemap-parts.ts).
 *
 * Plain data, no Next.js imports: the sitemap and scripts/test-lab-deep-links.mts read it too.
 */
import { POP_SECTIONS, type PopItem } from "./pop-culture";

/** The sections that get a page per item: all of them, since the second version. */
export const POP_PAGE_SECTIONS = ["sayings", "facts", "beyond", "themes", "screen", "books", "songs"] as const;

export type PopSectionId = (typeof POP_PAGE_SECTIONS)[number];
export type PopPage = { item: PopItem; section: PopSectionId };

export const POP_PAGES: PopPage[] = POP_SECTIONS.filter((s) => (POP_PAGE_SECTIONS as readonly string[]).includes(s.id)).flatMap((s) =>
  s.items.map((item) => ({ item, section: s.id as PopSectionId })),
);

/** What a search looks through for one item, as written: the list's one fold (lab-list.ts) is applied to both sides. */
export const popSearchText = (i: PopItem) =>
  [i.title, i.ask ?? "", i.by ?? "", i.note, i.kjv ?? "", i.quote ?? "", i.source ?? "", ...i.refs.map((r) => r.label)].join(" ");

export const popPagePath = (id: string) => `/pop-culture-bible/${id}`;
export const popPage = (id: string) => POP_PAGES.find((p) => p.item.id === id);
export const popSectionName = (id: string) => POP_SECTIONS.find((s) => s.id === id)?.name ?? "";

/** The sections that answer "is it in there?" (a Yes / Close / No), rather than "where does it come from?". */
export const ASKED = new Set<string>(["sayings", "facts", "beyond"]);

/**
 * The pages open to search and in the sitemap: the asked kinds. A film, book or song page is one sentence and a verse
 * for now (Fable, Dec 23), so it is noindex,follow and out of the sitemap until it has more.
 */
export const popIndexable = (p: PopPage) => ASKED.has(p.section);

const curly = (t: string) => t.replace(/"([^"]+)"/g, "\u201c$1\u201d");

/**
 * The page's title, the question people search: "Is “A drop in the bucket” in the Bible?"; a "Did you know?" item is
 * already a statement; Beyond the Bible asks its own ("Did Gandhi say ...?"); a book "Where does the title ... come
 * from?"; a film or a song "The Bible in ...".
 */
export function popPageTitle(p: PopPage): string {
  const t = p.item.title.replace(/[.]$/, "");
  if (p.item.ask) return p.item.ask;
  switch (p.section) {
    case "facts":
      return curly(p.item.title);
    case "books":
      return `Where does the title \u201c${t}\u201d come from?`;
    case "songs":
      return `The Bible in the song \u201c${t}\u201d`;
    case "screen":
    case "themes":
      return `The Bible in \u201c${t}\u201d`;
    default:
      return `Is \u201c${t}\u201d in the Bible?`;
  }
}

/** One or two sentences for search results: where it comes from, then the page's note (cut at a word, ~170 chars). */
export function popPageDescription(p: PopPage): string {
  // a "not there" saying: "From" the work it really comes from (Hamlet), "Compare" the Bible verses near it
  const no = popVerdict(p) === "no";
  const bible = p.item.refs.filter((r) => !r.work || r.work === "bible").map((r) => r.label);
  const other = p.item.refs.filter((r) => r.work && r.work !== "bible").map((r) => r.label);
  const all = p.item.refs.map((r) => r.label);
  const where = !all.length
    ? ""
    : no
      ? `${other.length ? `From ${other.join(" and ")}. ` : ""}${bible.length ? `Compare ${bible.join(" and ")}. ` : ""}`
      : `From ${all.join(" and ")}. `;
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
  // second version (Dec 23)
  "give-up-ghost", // "gave up the ghost"
  "house-order", // "Set thine house in order"
  "gird-loins", // "Gird up now thy loins"
  "iron-iron", // "Iron sharpeneth iron"
  "bread-waters", // "Cast thy bread"
  "judge-not", // "that ye be not judged"
  "pure-all-pure", // "Unto the pure"
  "multitude-sins", // "cover the multitude of sins"
  "lamb-slaughter", // "as a lamb to the slaughter"
  "fallen-grace", // "ye are fallen from grace"
  "bear-burdens", // "Bear ye one another's burdens"
  "alpha-omega", // "I am Alpha and Omega"
  "rod-iron", // "he shall rule them with a rod of iron"
]);
const OTHER_WORDS = new Set([
  "writing-wall", // a hand "wrote ... upon the plaister of the wall"; "this is the writing that was written"
  "other-cheek", // "smite thee on thy right cheek, turn to him the other also"
  "wolf-sheep", // "in sheep's clothing, but inwardly they are ravening wolves"
  "feet-clay", // "his feet part of iron and part of clay"
  "reap-sow", // "whatsoever a man soweth, that shall he also reap"
  // second version (Dec 23)
  "bite-dust", // "lick the dust"
  "no-rest-wicked", // "no peace ... unto the wicked"
  "golden-rule", // "whatsoever ye would that men should do to you, do ye even so to them"
  "faith-mountains", // "all faith, so that I could remove mountains"
  "fatted-calf", // "bring hither the fatted calf, and kill it"
  "first-stone", // "let him first cast a stone at her"
  "scales-eyes", // "there fell from his eyes as it had been scales"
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
/** For the films, books and songs: what the link to the Bible is, and how sure (themes say whose reading it is). */
const BASIS = { author: "The author said so", stated: "The makers said so", reading: "A common reading" } as const;

export function popAnswer(p: PopPage): string {
  const own = p.item.answer ?? ANSWERS[p.item.id];
  if (own) return own;
  if (!p.item.refs.length) return "";
  const where = p.item.refs[0].label;
  if (p.section === "themes") return `${BASIS[p.item.basis ?? "reading"]}: ${where}.`;
  if (p.section === "books" || p.section === "screen" || p.section === "songs") return `The Bible behind it: ${where}.`;
  if (p.section !== "sayings") return "";
  if (CLOSE.has(p.item.id)) return `Close: ${where}, in slightly different words.`;
  if (OTHER_WORDS.has(p.item.id)) return `Close: ${where}, in other words.`;
  return `Yes: ${where}.`;
}

/**
 * The answer as one of three marks, for the chips and the filter on the list: "yes" (the text has it, or both readings
 * are right), "close" (close words, the idea, the story), "no" (not in it, or credited to the wrong person). Only for
 * the asked sections (ASKED); a film, book or song has none.
 */
export type PopVerdict = "yes" | "close" | "no";
export function popVerdict(p: PopPage): PopVerdict | null {
  if (!ASKED.has(p.section)) return null;
  const a = popAnswer(p);
  if (/^(Yes|Both)\b/.test(a)) return "yes";
  if (/^No\b/.test(a)) return "no";
  return a ? "close" : null;
}
export const VERDICT_LABEL: Record<PopVerdict, string> = { yes: "It\u2019s there", close: "Close", no: "Not there" };

/** The translation a quote from another work is copied from, as the page names it (every version used has one: test-lab-deep-links). */
export const VERSION_NOTE: Record<string, string> = {
  "legge-ttc": "tr. James Legge, 1891",
  "legge-an": "tr. James Legge",
  sujato: "tr. Bhikkhu Sujato",
  "sc-en": "tr. Bhikkhu Sujato",
  besant: "tr. Annie Besant",
  pickthall: "tr. Marmaduke Pickthall, 1930",
  redhouse: "tr. James W. Redhouse, 1881",
  kulp: "tr. Joshua Kulp (Mishnah Yomit)",
  taylor: "tr. Charles Taylor, 1897",
  davidson: "the William Davidson translation",
  muller: "tr. F. Max M\u00fcller",
  long: "tr. George Long, 1862",
  higginson: "tr. Thomas W. Higginson, 1865",
  "giles-aow": "tr. Lionel Giles, 1910",
  "jowett-dial": "tr. Benjamin Jowett",
  veitch: "tr. John Veitch",
  common: "tr. Thomas Common, 1909",
  pg1524: "Shakespeare's text",
  "us-1928": "the 1928 American edition",
  "mills-yasna": "tr. L. H. Mills, 1887",
  griffith: "tr. Ralph T. H. Griffith",
  townsend: "tr. George Fyler Townsend",
};
