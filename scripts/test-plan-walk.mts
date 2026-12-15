// Checks for src/lib/plan-walk.ts (the reader's plan line and "Next in your plan", UX batch 4).
// Run: npx tsx scripts/test-plan-walk.mts
import type { BookRef } from "../src/lib/catalog";
import { walkOf } from "../src/lib/plan-walk";
let pass = 0, fail = 0;
const check = (name: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) === JSON.stringify(want)) pass++;
  else { fail++; console.log(`FAIL ${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); }
};
const psa = (n: number): BookRef => ({ work: "bible", book: "psa", chapter: n });
const days = [[1, 2, 3, 4, 5].map(psa), [6, 7, 8, 9, 10].map(psa), [11, 12, 13, 14, 15].map(psa)];
const DAY = 86_400_000;
const start = new Date(2026, 11, 1, 9).getTime();
const now = start + 60_000; // day 1
const plan = { id: "psalms-30", name: "Psalms in 30 days", start, days };
const ticked = new Set<number>();
const done = (r: BookRef) => ticked.has(r.chapter);

let w = walkOf([plan], psa(1), done, now);
check("day 1, first of five", [w?.day, w?.pos, w?.count], [1, 1, 5]);
check("next is Psalm 2", w?.next?.chapter, 2);
check("name carried", w?.name, "Psalms in 30 days");

ticked.add(2);
w = walkOf([plan], psa(1), done, now);
check("next skips a ticked one", w?.next?.chapter, 3);

ticked.add(3); ticked.add(4); ticked.add(5);
w = walkOf([plan], psa(1), done, now);
check("last unread of the day: nothing after, none before but this one -> next day", [w?.next?.chapter, w?.nextDay], [6, 2]);
w = walkOf([plan], psa(5), done, now);
check("later ones done: wraps to the unread before", w?.next?.chapter, 1);

check("a chapter outside the day shows nothing", walkOf([plan], psa(8), done, now), null);
check("a chapter in no plan shows nothing", walkOf([plan], { work: "bible", book: "jhn", chapter: 1 }, done, now), null);

// day 2 on the calendar (but day 1 not finished): both days count as "today"
ticked.clear();
const later = start + DAY + 60_000;
check("calendar day 2 chapter shows", walkOf([plan], psa(7), done, later)?.day, 2);
check("catch-up day 1 chapter shows", walkOf([plan], psa(1), done, later)?.day, 1);
check("day 3 is not yet today", walkOf([plan], psa(12), done, later), null);

// finished plan: no bar
[...Array(15)].forEach((_, i) => ticked.add(i + 1));
check("finished plan shows nothing", walkOf([plan], psa(3), done, now), null);

// the most recently started plan wins when two hold the chapter
ticked.clear();
const other = { id: "x", name: "Other", start: start + 1000, days: [[psa(1), psa(9)]] };
check("newest plan wins", walkOf([plan, other], psa(1), done, now + 2000)?.name, "Other");
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
