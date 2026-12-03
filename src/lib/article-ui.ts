/**
 * Small pure rules behind the article page's controls (my brother's ticket, Dec 3). Kept apart from the components
 * so scripts/test-articles.mts can check them without a browser.
 */

/* ---------- "Further study": related articles, a few at a time ---------- */

/** How many related articles "Further study" shows at once. */
export const RELATED_PAGE_SIZE = 2;

/**
 * One page of a list: which items show, and whether there is a page before or after. `page` is clamped, so a list
 * that shrank (another depth, another article) never lands on an empty page.
 */
export function pageOf<T>(items: readonly T[], page: number, size = RELATED_PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const at = Math.min(Math.max(0, Math.floor(page) || 0), pages - 1);
  return {
    items: items.slice(at * size, at * size + size),
    page: at,
    pages,
    hasPrev: at > 0,
    hasNext: at < pages - 1,
  };
}

/* ---------- the top bar that hides on scroll-down and comes back on any scroll-up ---------- */

export type BarState = { hidden: boolean; lastY: number };

/** At or above this scroll position the bar always shows (the page's top). */
export const BAR_TOP_ZONE = 48;
/** How far the page must move down (in one go or in small steps) before the bar hides: no flicker on a twitchy thumb. */
export const BAR_DOWN_TOLERANCE = 12;

/**
 * The next state of the bar for a new scroll position `y`. `max` is the furthest the page can scroll: iOS's bounce
 * reports positions past either end, and the bounce back at the bottom must not count as a scroll-up.
 * - near the top: shown;
 * - any move up: shown;
 * - a move down of at least BAR_DOWN_TOLERANCE (small moves add up, as `lastY` only follows a change): hidden.
 */
export function nextBarState(s: BarState, y: number, max = Infinity): BarState {
  const at = Math.min(Math.max(0, y), Math.max(0, max));
  if (at <= BAR_TOP_ZONE) return { hidden: false, lastY: at };
  const d = at - s.lastY;
  if (d < 0) return { hidden: false, lastY: at };
  if (d >= BAR_DOWN_TOLERANCE) return { hidden: true, lastY: at };
  return s; // a small step down: wait (and keep where the step began)
}

/* ---------- Download PDF: with or without the reader's reflection answers ---------- */

/** Whether Download PDF should ask "With my answers / Without": only when this reader has written an answer. */
export function pdfAsksAboutAnswers(answers: readonly string[]) {
  return answers.some((a) => a.trim() !== "");
}

/** <html data-print-answers="…"> while printing: globals.css hides the answers from the PDF when "hide". */
export const PRINT_ANSWERS_ATTR = "data-print-answers";
