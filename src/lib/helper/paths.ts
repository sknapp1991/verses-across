/**
 * The internal pages the helper may open (open_page): checked in the Worker, and again in the browser before it
 * navigates. No imports, so the browser bundle can use it without the tool definitions (and zod).
 */

/**
 * Pages with fixed addresses (the public Study lab's seven, src/lib/study-lab.ts, and the main pages). The tools waiting
 * in the private lab (private-lab.ts GRADUATING_PAGES) are left out until they graduate; scripts/test-lab-seven.mts
 * checks both.
 */
export const ALLOWED_PAGES = [
  "/read",
  "/about",
  "/start",
  "/articles",
  "/themes",
  "/groups",
  "/study-lab",
  "/study-paths",
  "/whats-new",
  "/coming-soon",
  "/bible-history",
  "/differences",
  "/speed-reader",
  "/time-and-place",
  "/echoes",
  "/pop-culture-bible",
  "/word-journeys",
  "/aleph-alpha-alif",
  // (Dec 29) meeting readers where they are (helper/seasons.ts): hard days, a grieving child, help, example notes, prayers
  "/hard-days",
  "/hard-days/children",
  "/help",
  "/study-notes",
  "/prayers",
] as const;
/** The pages about texts their communities keep private (restricted-doorways.ts; RESTRICTED_TEXTS_RULE points to them). */
const DOORWAY_PAGES = ["/read/druze-epistles-of-wisdom", "/read/alawite-sacred-books", "/read/aboriginal-secret-sacred"];
/** Pages with one slug after them: an article (/articles/<slug>) or a theme (/themes/<id>). */
const SLUG_PAGES = ["/articles/", "/themes/"];
const SLUG = /^[a-z0-9][a-z0-9-]{0,80}$/;
/** A chapter address: /read/<work>/<book>/<chapter> (open_passage is the better tool, but this is safe too). */
const READ = /^\/read\/[a-z0-9][a-z0-9-]{0,60}\/[a-z0-9][a-z0-9-]{0,60}\/\d{1,4}$/;

/**
 * The internal address to open, or null when it isn't one the helper may open. Only a path on this site: no scheme,
 * host, "//", backslash, "..", encoded characters, query, or a "#" other than "#v<verse>" on a chapter. A trailing "/"
 * is dropped.
 */
export function safeInternalPath(raw: string): string | null {
  if (typeof raw !== "string") return null;
  let p = raw.trim();
  if (!p.startsWith("/") || p.startsWith("//") || /[\\%@:?\s]/.test(p) || p.includes("..")) return null;
  let hash = "";
  const h = p.indexOf("#");
  if (h >= 0) {
    hash = p.slice(h);
    p = p.slice(0, h);
    if (!/^#v\d{1,4}[a-z]?$/.test(hash)) return null;
  }
  if (p.length > 1) p = p.replace(/\/+$/, "");
  if ((ALLOWED_PAGES as readonly string[]).includes(p) || DOORWAY_PAGES.includes(p)) return hash ? null : p;
  for (const pre of SLUG_PAGES) if (p.startsWith(pre) && SLUG.test(p.slice(pre.length))) return hash ? null : p;
  if (READ.test(p)) return p + hash;
  return null;
}
