/**
 * Traditions with a landing page (my brother, hub 7de366c3: "a uniquely made homepage overviewing in detail, but
 * segmented, clear and concise"). Kept apart from the pages' content (src/lib/traditions.ts) so the library menu can
 * show the button without loading every page. Add an id here when its data/traditions/<id>.json is reviewed.
 */
export const TRADITION_PAGE_IDS = [
  "christianity",
  "judaism",
  "islam",
  "hinduism",
  "yoga",
  "buddhism",
  "sikhism",
  "jainism",
  "zoroastrianism",
  "yezidi",
  "mandaean",
  "bahai",
  "taoism",
  "confucianism",
  "shinto",
  "african",
  "indigenous",
  "secular",
  "greco-roman",
  "european",
  "ancient-near-east",
  "psychology",
] as const;
export type TraditionPageId = (typeof TRADITION_PAGE_IDS)[number];

export const hasTraditionPage = (id: string): id is TraditionPageId => (TRADITION_PAGE_IDS as readonly string[]).includes(id);

/** The landing page's address: the app's Home with ?tradition=, so it opens in the main area beside the menu. */
export const traditionHref = (id: string) => `/read?tradition=${encodeURIComponent(id)}`;
