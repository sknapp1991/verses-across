// Checks for src/lib/return-to.ts (Back reopens the sheet you left from). Run: npx tsx scripts/test-return-to.mts
import { matchesReturn, RETURN_MAX_AGE } from "../src/lib/return-to";
let pass = 0, fail = 0;
const check = (name: string, got: unknown, want: unknown) => {
  if (got === want) pass++;
  else { fail++; console.log(`FAIL ${name}: got ${got}, want ${want}`); }
};
const now = 1_000_000_000;
const note = { sheet: "", from: "/read/bible/jhn/3?v=kjv", at: now - 60_000 };
check("back to the same chapter reopens", matchesReturn(note, "/read/bible/jhn/3?v=kjv,web", true, now), true);
check("not by Back: no reopen", matchesReturn(note, "/read/bible/jhn/3", false, now), false);
check("another page: no reopen", matchesReturn(note, "/read/bible/jhn/4", true, now), false);
check("too old: no reopen", matchesReturn({ ...note, at: now - RETURN_MAX_AGE - 1 }, "/read/bible/jhn/3", true, now), false);
check("no note: no reopen", matchesReturn(null, "/read/bible/jhn/3", true, now), false);
check("hash ignored", matchesReturn(note, "/read/bible/jhn/3#v16", true, now), true);
console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
