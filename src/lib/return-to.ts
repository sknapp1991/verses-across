/**
 * Back returns to the sheet you left from (Skylar, Dec 2: "I clicked on More > Themes and then the back button and it
 * brought me to the bible I was reading - I would like it to bring me back to that More menu").
 *
 * A sheet isn't a page, so the browser's history only knows the chapter under it. Before a sheet sends the reader to
 * another page, `leaveSheetFor` notes which sheet was open and on which page. When the reader comes BACK (a popstate)
 * to that page, `takeReturnSheet` hands the sheet back once, so it reopens. Reaching that page any other way (a link,
 * a fresh load) never reopens anything, and the note is dropped. Pure part exported for tests.
 */

const KEY = "va-return-sheet";
export const RETURN_MAX_AGE = 30 * 60 * 1000; // a note older than half an hour is ignored

export type ReturnNote = { sheet: string; from: string; at: number };

const pathOf = (s: string) => s.split(/[?#]/)[0];

/** Should arriving at `here` (by Back, or not) reopen the noted sheet? */
export function matchesReturn(note: ReturnNote | null, here: string, byBack: boolean, now: number): boolean {
  if (!note || !byBack) return false;
  if (now - note.at > RETURN_MAX_AGE) return false;
  return pathOf(note.from) === pathOf(here);
}

const pageNow = () => location.pathname + location.search;

let popped = false;
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    popped = true;
  });
}

/** Call from the sheet right before it navigates away. */
export function leaveSheetFor(sheet: string): void {
  try {
    const note: ReturnNote = { sheet, from: pageNow(), at: Date.now() };
    sessionStorage.setItem(KEY, JSON.stringify(note));
  } catch {
    /* storage blocked: Back just goes to the page, as before */
  }
}

/** Call when a page that can show the sheet appears (mount or path change). The sheet to reopen, once, or null. */
export function takeReturnSheet(): string | null {
  const byBack = popped;
  popped = false;
  let note: ReturnNote | null = null;
  try {
    note = JSON.parse(sessionStorage.getItem(KEY) || "null");
  } catch {
    return null;
  }
  if (!note) return null;
  const hit = matchesReturn(note, pageNow(), byBack, Date.now());
  // Used, or reached this page another way: the note is spent either way when we're back on its page.
  if (hit || pathOf(note.from) === pathOf(pageNow())) {
    try {
      sessionStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  }
  return hit ? note.sheet : null;
}
