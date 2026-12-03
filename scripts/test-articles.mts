// Checks for src/lib/article-ui.ts (the article page's paging, hide-on-scroll bar and PDF choice).
// Run: npx tsx scripts/test-articles.mts
import { BAR_DOWN_TOLERANCE, BAR_TOP_ZONE, nextBarState, pageOf, pdfAsksAboutAnswers, type BarState } from "../src/lib/article-ui";
let pass = 0, fail = 0;
const check = (name: string, got: unknown, want: unknown) => {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) pass++;
  else { fail++; console.log(`FAIL ${name}: got ${g}, want ${w}`); }
};

/* paging the related articles */
const five = ["a", "b", "c", "d", "e"];
check("first page", pageOf(five, 0), { items: ["a", "b"], page: 0, pages: 3, hasPrev: false, hasNext: true });
check("middle page", pageOf(five, 1), { items: ["c", "d"], page: 1, pages: 3, hasPrev: true, hasNext: true });
check("last page, partly full", pageOf(five, 2), { items: ["e"], page: 2, pages: 3, hasPrev: true, hasNext: false });
check("past the end clamps", pageOf(five, 9).page, 2);
check("negative clamps", pageOf(five, -3).page, 0);
check("NaN is the first page", pageOf(five, NaN).page, 0);
check("two items: one page, no buttons", pageOf(["a", "b"], 0), { items: ["a", "b"], page: 0, pages: 1, hasPrev: false, hasNext: false });
check("empty list", pageOf([], 0), { items: [], page: 0, pages: 1, hasPrev: false, hasNext: false });
check("a list that shrank", pageOf(["a", "b", "c"], 4).items, ["c"]);
check("other page size", pageOf(five, 1, 3).items, ["d", "e"]);

/* the hide-on-scroll bar */
const run = (ys: number[], max = Infinity) => {
  let s: BarState = { hidden: false, lastY: 0 };
  return ys.map((y) => (s = nextBarState(s, y, max)).hidden);
};
check("shown at the top", run([0]), [false]);
check("in the top zone, even going down", run([10, 30, BAR_TOP_ZONE]), [false, false, false]);
check("a scroll down hides", run([200]), [true]);
check("any scroll up shows", run([200, 199]), [true, false]);
check("down again hides", run([200, 150, 150 + BAR_DOWN_TOLERANCE]), [true, false, true]);
check("small steps down add up", run([100, 104, 108, 112, 116]), [true, true, true, true, true]);
check("small steps from shown add up", run([200, 150, 154, 158, 162]), [true, false, false, false, true]);
check("standing still keeps it", run([300, 300, 300]), [true, true, true]);
check("back to the top shows", run([500, 600, 20]), [true, true, false]);
check("iOS bounce above the top shows", run([300, -40]), [true, false]);
check("iOS bounce past the bottom is not a scroll-up", run([900, 1000, 1060, 1000], 1000), [true, true, true, true]);

/* Download PDF: ask only when there is an answer */
check("no questions: no choice", pdfAsksAboutAnswers([]), false);
check("empty answers: no choice", pdfAsksAboutAnswers(["", "  ", "\n"]), false);
check("one answer: the choice", pdfAsksAboutAnswers(["", "I think so"]), true);

console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
