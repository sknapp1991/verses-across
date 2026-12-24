/**
 * Articles library (ROADMAP AR, my brother's design, hub 5e5cf67c, Nov 20). Each article has up to three depths of
 * the same piece: Short (~500–700 words), Medium (~2,000+) and Extensive (~3,500–4,500), written from one research
 * pass so they share a thesis. Source: data/articles/<slug>/article.json + short.md / medium.md / long.md, built by
 * scripts/build-articles.mts into public/articles/ (index.json + <slug>.json).
 *
 * Status: "draft" never leaves the repo; "review" builds an unlisted, noindex preview page (for my brother's review
 * before publication); "published" is listed, searchable and in the sitemap. Articles are signed "The Verses Across
 * team"; anything AI wrote says so.
 */

export type Depth = "short" | "medium" | "long";
export const DEPTHS: Depth[] = ["short", "medium", "long"];
export const DEPTH_LABEL: Record<Depth, string> = { short: "Short", medium: "Medium", long: "Extensive" };

export type ArticleStatus = "draft" | "review" | "published";

export type TocEntry = { id: string; text: string; level: 2 | 3 };
export type TierInfo = { words: number; minutes: number };

/**
 * A word from another language, a name or a book the article mentions (hub 9c346b55, b53fdab9): listed in the
 * Study guide, and its first mention in the text opens the same card. `gloss`: how the article itself explains it
 * (the words in brackets after it). `card`: a short summary from Wikipedia or Wiktionary (CC BY-SA, credited and
 * linked), fetched ahead of time by scripts/article-refs.mts.
 */
export type StudyRef = {
  key: string;
  kind: "word" | "name" | "book";
  label: string;
  lang?: string;
  by?: string;
  gloss?: string;
  read?: string;
  card?: { source: "Wikipedia" | "Wiktionary"; title: string; text: string; url: string };
};
/**
 * One work the article cites, in the translation on this site that it quotes (the "Sources" list at its end,
 * recs-articles-dec23 #5; built by scripts/article-sources.mts from the text's own links, never typed by hand).
 */
export type ArticleSource = {
  work: string;
  /** the work's name in the catalog ("The Quran") */
  title: string;
  version: string;
  /** "tr. Marmaduke Pickthall", "by William James", "AI translation (Claude, Anthropic) from the Arabic"… */
  credit: string;
  /** "1930", or "1611 translation, 1769 Oxford standard text" */
  year: string;
  /** the first chapter it cites, in our reader */
  href: string;
  /** the books cited, for a work of many ("Middle Discourses (Majjhima Nikāya)"), at most four, `more` past that */
  books?: string[];
  more?: number;
  ai?: true;
};
export type Tier = TierInfo & { html: string; toc: TocEntry[]; study?: StudyRef[]; sources?: ArticleSource[] };
export type RelatedArticle = { slug: string; title: string; volume: number; shared: string[] };

export type ArticleSummary = {
  slug: string;
  title: string;
  /** a short title for the book's spine in the bookcase ("Truth Pt 1"); else the title before its colon */
  spine?: string;
  subtitle?: string;
  /** 1–10, see VOLUMES */
  volume: number;
  /** A series the article belongs to, e.g. "Pop culture Bible" (generated from the deep dives, hub 70070689); see SERIES */
  series?: string;
  traditions: string[];
  themes: string[];
  status: ArticleStatus;
  /** YYYY-MM-DD; may be empty while in review */
  date: string;
  /** YYYY-MM-DD: when the text last changed (article.json "modified", else the last commit to its folder; build-articles) */
  modified?: string;
  summary: string;
  /**
   * The search-result and share-card line, at most DESCRIPTION_MAX characters (recs-articles-dec23 #3): article.json
   * "description", else the summary cut at a word boundary (scripts/build-articles.mts fills it in for every article).
   */
  description?: string;
  /** e.g. "Written with AI from the team's outline; quotations checked against the texts on this site." */
  aiNote?: string;
  depths: Partial<Record<Depth, TierInfo>>;
  /**
   * Its cover on the Articles page and over its title (Articles v3, hub b7f7ef6bd6e44c97): one of its own paintings
   * (public/article-img/<slug>/, 1216×832), chosen by scripts/build-articles.mts, with its caption from the Markdown.
   * The reader shows it over the title and leaves its figure out of the text. None: the drawn pattern (article-cover.ts).
   */
  cover?: { src: string; alt: string; caption?: string };
};

/**
 * The AI note's first sentence, for the one quiet line under the byline (recs-articles-dec23 #5): "Drafted with AI from
 * the Verses Across team's topic plan, then checked against the texts on this site." The full note stays at the end.
 * A sentence ends at ". " before a capital, but not after an initial ("R. H. Charles").
 */
export function aiLine(note: string | undefined): string {
  const t = (note ?? "").replace(/\s+/g, " ").trim();
  if (!t) return "";
  const re = /\.\s+(?=[A-Z])/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(t))) {
    const before = t.slice(0, m.index);
    if (/(?:^|[\s(])[A-Z]$/.test(before) || /\b(?:Dr|St|Mr|Mrs|Rev|tr|ed|vol|no)$/i.test(before)) continue; // an initial or an abbreviation
    return before + ".";
  }
  return t;
}

/**
 * The bookcase's copy of an article (the article page sends every published one to the browser): only what the
 * bookcase, Up next and series progress read, so each page carries ~10 KB less (the summary, the AI note, the
 * description and the cover stay on the article's own page).
 */
export function shelfCopy(a: ArticleSummary): ArticleSummary {
  return {
    slug: a.slug,
    title: a.title,
    ...(a.spine ? { spine: a.spine } : {}),
    ...(a.subtitle ? { subtitle: a.subtitle } : {}),
    volume: a.volume,
    ...(a.series ? { series: a.series } : {}),
    traditions: a.traditions,
    themes: a.themes,
    status: a.status,
    date: a.date,
    summary: "",
    depths: a.depths,
  };
}

/** The paintings' own size (scripts/build-articles.mts writes it on every article picture too). */
export const COVER_W = 1216;
export const COVER_H = 832;

export type Article = ArticleSummary & { tiers: Partial<Record<Depth, Tier>>; related?: RelatedArticle[] };

/** The ten volumes (my brother's canon, Nov 20). */
export const VOLUMES: { n: number; name: string; scope: string }[] = [
  { n: 1, name: "Pillars of the Soul", scope: "Virtues, vices and inner states" },
  { n: 2, name: "The Sacred Bestiary", scope: "Animals and mythic creatures" },
  { n: 3, name: "Sacred Flora & Harvest", scope: "Trees, herbs, seeds and the harvest" },
  { n: 4, name: "Elements, Cosmos & Geography", scope: "Nature, the heavens and sacred places" },
  { n: 5, name: "Sacred Numbers, Geometry & Objects", scope: "Numbers, ritual objects and sacred order" },
  { n: 6, name: "Archetypal Figures & Roles", scope: "The exile, the prophet, the trickster, the shepherd…" },
  { n: 7, name: "Parables, Myths & Narratives", scope: "Floods, returns, descents and cosmic battles" },
  { n: 8, name: "Sacred Practices & Rituals", scope: "Fasting, pilgrimage, prayer, silence" },
  { n: 9, name: "Comparative Theology & Metaphysics", scope: "Grace and karma, free will, the problem of evil" },
  { n: 10, name: "Eschatology & the Afterlife", scope: "Time, death and last things" },
];

/** The Pop culture Bible series: articles generated from its deep dives (scripts/build-deepdive-articles.mts). */
export const POP_SERIES = "Pop culture Bible";
/** Series pages: where a series' label links to. */
export const SERIES: Record<string, { href: string }> = { [POP_SERIES]: { href: "/pop-culture-bible" } };

export const volumeName = (n: number) => VOLUMES.find((v) => v.n === n)?.name ?? `Volume ${n}`;

/** "3 min · 10 min · 18 min" for a card. */
export const depthBadges = (a: ArticleSummary) =>
  DEPTHS.filter((d) => a.depths[d]).map((d) => `${DEPTH_LABEL[d]} · ${a.depths[d]!.minutes} min`);

/** A meta description's most characters: search results cut at about this many. */
export const DESCRIPTION_MAX = 155;

/**
 * A text cut to at most `max` characters at a word boundary, with "…" when cut (the description of an article that has
 * none of its own: its summary, shortened). Counts characters, not UTF-16 units.
 */
export function shortDescription(text: string, max = DESCRIPTION_MAX): string {
  const t = text.replace(/\s+/g, " ").trim();
  const chars = Array.from(t);
  if (chars.length <= max) return t;
  const cut = chars.slice(0, max - 1).join(""); // (room for the "…")
  const sp = cut.lastIndexOf(" ");
  return `${(sp > max / 2 ? cut.slice(0, sp) : cut).replace(/[\s,;:.\-–—]+$/, "")}…`;
}
