// Checks for src/lib/reflection.ts: the end-of-chapter reflection's questions, and the save / resync rules that keep the
// note box from overwriting a chapter note changed elsewhere (Ask AI's "Save as note", a sync).
// Run: npx tsx scripts/test-reflection.mts
import { REFLECTION_QUESTIONS, reflectionQuestion, reflectionResync, reflectionSaveDue } from "../src/lib/reflection";
let pass = 0, fail = 0;
const check = (name: string, got: unknown, want: unknown) => {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) pass++;
  else { fail++; console.log(`FAIL ${name}: got ${g}, want ${w}`); }
};

/* questions: one fixed pick per chapter, cycling with "Another question" */
check("same chapter, same question", reflectionQuestion("bible/gen/1"), reflectionQuestion("bible/gen/1"));
check("a full cycle comes back", reflectionQuestion("bible/gen/1", REFLECTION_QUESTIONS.length), reflectionQuestion("bible/gen/1"));
check("next is different", reflectionQuestion("bible/gen/1", 1) !== reflectionQuestion("bible/gen/1"), true);
check("every question reachable", new Set(REFLECTION_QUESTIONS.map((_, i) => reflectionQuestion("quran/2/1", i))).size, REFLECTION_QUESTIONS.length);
check("no tradition-specific words", REFLECTION_QUESTIONS.some((q) => /\b(god|lord|pray|sin|faith|scripture|jesus|allah|buddha)\b/i.test(q)), false);

/* a small model of the box: the saved note, the box's copy, and whether a key was pressed since the last save */
type Box = { saved: string; note: string | null; typed: boolean };
const type = (b: Box, t: string) => { b.note = t; b.typed = true; };
const save = (b: Box) => { if (reflectionSaveDue(b.typed, b.note, b.saved)) { b.typed = false; b.saved = b.note!.trim(); } };
const resync = (b: Box) => { if (reflectionResync(b.typed, b.note, b.saved)) b.note = null; };
const shown = (b: Box) => b.note ?? b.saved;

{
  const b: Box = { saved: "", note: null, typed: false };
  type(b, "It stayed with me ");
  save(b);
  check("typing is saved", b.saved, "It stayed with me");
  resync(b);
  check("a save that only trimmed doesn't reset the box mid-word", shown(b), "It stayed with me ");
  // Ask AI saves to the same chapter note afterwards (nothing typed here since)
  b.saved = "It stayed with me\n\nFrom Ask AI: context";
  save(b); // (a blur or the 600 ms timer firing late)
  check("a stale copy never overwrites an outside change", b.saved, "It stayed with me\n\nFrom Ask AI: context");
  resync(b);
  check("the box shows the outside change", shown(b), "It stayed with me\n\nFrom Ask AI: context");
  type(b, shown(b) + " more");
  save(b);
  check("typing after the resync builds on it", b.saved, "It stayed with me\n\nFrom Ask AI: context more");
}
{
  const b: Box = { saved: "old", note: null, typed: false };
  b.saved = "from another device"; // a sync while the box is just showing
  save(b);
  check("nothing typed, nothing saved", b.saved, "from another device");
  check("and it shows the synced note", shown(b), "from another device");
}
{
  const b: Box = { saved: "a note", note: null, typed: false };
  type(b, "");
  save(b);
  check("clearing the box removes the note", b.saved, "");
  resync(b);
  check("the cleared box stays as it is", shown(b), "");
}

console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
