/**
 * The "← Luke 23" bubble (page-chrome.tsx, Dec 28 test round): shows only on the page opened straight from the reading,
 * not on later pages, not on the reading itself, and not again once put away on that visit.
 *   npx tsx scripts/test-back-pill.mts
 */
import { pillShows } from "../src/components/page-chrome";

let fails = 0;
const check = (name: string, ok: boolean) => {
  if (!ok) fails++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}`);
};
const to = { url: "/read/bible/luk/23?v=kjv", path: "/read/bible/luk/23" };
check("opened from the reading: shows", pillShows("/differences", "/read/bible/luk/23", to, "", "5"));
check("one more step away: gone", !pillShows("/about", "/differences", to, "", "6"));
check("on the reading itself: no", !pillShows("/read/bible/luk/23", "/differences", to, "", "6"));
check("put away on this visit: gone", !pillShows("/differences", "/read/bible/luk/23", to, "/differences|/read/bible/luk/23?v=kjv|5", "5"));
check("put away on an earlier visit: back", pillShows("/differences", "/read/bible/luk/23", to, "/differences|/read/bible/luk/23?v=kjv|5", "9"));
check("put away for another chapter: shows", pillShows("/differences", "/read/bible/luk/23", to, "/differences|/read/bible/jhn/3|5", "5"));
console.log(fails ? `\n${fails} failed` : "\nall passed");
process.exit(fails ? 1 : 0);
