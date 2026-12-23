/**
 * Safety in study groups on this device (Dec 22, docs/psychology-for-people-and-ai.md rec. 6): mutes and hidden
 * messages in a stand-in storage, how a chat line shows, and the body of a message report (the words only when the
 * reader ticks it). Run: npx tsx scripts/test-group-safety.mts. The server side is in scripts/test-group-listings.mts.
 */
import { buildMessageReport, clearGroupSafety, lineView, MAX_HIDDEN, readSafety, safetyVersion, SAFETY_KEY, setHidden, setMuted, subscribeSafety, type SafetyStore } from "../src/lib/group-safety";
import { MESSAGE_TEXT_MAX } from "../src/lib/open-groups";

let pass = 0;
let fail = 0;
function check(name: string, ok: unknown, detail = "") {
  if (ok) pass++;
  else fail++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${!ok && detail ? `  (${detail})` : ""}`);
}
const store = (): SafetyStore & { map: Map<string, string> } => {
  const map = new Map<string, string>();
  return { map, getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, String(v)) };
};

/* ---- mutes and hidden messages ---- */
const s = store();
check("nothing yet", readSafety("G1", s).muted.length === 0 && readSafety("G1", s).hidden.length === 0);
let heard = 0;
const off = subscribeSafety(() => heard++);
const v0 = safetyVersion();
setMuted("G1", "m-sam", true, s);
setMuted("G1", "m-sam", true, s);
check("mute once (twice is the same)", JSON.stringify(readSafety("G1", s).muted) === JSON.stringify(["m-sam"]));
check("listeners hear each save", heard === 2 && safetyVersion() === v0 + 2);
off();
check("per group: another group is untouched", readSafety("G2", s).muted.length === 0);
setHidden("G1", "msg-1", true, s);
check("hide one message", readSafety("G1", s).hidden.includes("msg-1"));
setMuted("G1", "m-sam", false, s);
check("unmute", readSafety("G1", s).muted.length === 0 && readSafety("G1", s).hidden.length === 1);
setHidden("G1", "msg-1", false, s);
check("nothing left: the group's entry goes", !(JSON.parse(s.map.get(SAFETY_KEY) ?? "{}") as Record<string, unknown>).G1);
for (let i = 0; i < MAX_HIDDEN + 30; i++) setHidden("G3", `h${i}`, true, s);
const h = readSafety("G3", s).hidden;
check("hidden messages are capped, the oldest go first", h.length === MAX_HIDDEN && h[0] === "h30" && h[h.length - 1] === `h${MAX_HIDDEN + 29}`);
const bad = store();
bad.setItem(SAFETY_KEY, "{not json");
check("damaged storage reads as nothing", readSafety("G1", bad).muted.length === 0);
const bad2 = store(); // (a fresh one: what's read is kept in memory for the page view, like another tab's write until its storage event)
bad2.setItem(SAFETY_KEY, JSON.stringify({ G1: { muted: [1, "ok", null, "x".repeat(200)], hidden: "no" } }));
check("damaged entries are cleaned", JSON.stringify(readSafety("G1", bad2)) === JSON.stringify({ muted: ["ok"], hidden: [] }));
check("no storage at all: saving doesn't throw, and the mute holds for this page view", (() => {
  setMuted("G1", "a", true, null);
  return readSafety("G1", null).muted.includes("a");
})());
const full: SafetyStore = { getItem: () => null, setItem: () => { throw new Error("QuotaExceededError"); } };
setHidden("G1", "msg-7", true, full);
check("storage full: the hide still holds for this page view", readSafety("G1", full).hidden.includes("msg-7"));
const leave = store();
setMuted("G5", "m-x", true, leave);
setMuted("G6", "m-y", true, leave);
clearGroupSafety("G5", leave);
check("leaving a group clears only its entry", readSafety("G5", leave).muted.length === 0 && readSafety("G6", leave).muted.includes("m-y") && !(leave.map.get(SAFETY_KEY) ?? "").includes("G5"));

/* ---- how a line shows ---- */
const safe = { muted: ["m-sam"], hidden: ["msg-9"] };
check("a muted member's line folds", lineView(safe, { id: "msg-1", from: "m-sam", mine: false }) === "muted");
check("a hidden line folds as hidden (even from a muted member)", lineView(safe, { id: "msg-9", from: "m-sam", mine: false }) === "hidden");
check("others show", lineView(safe, { id: "msg-2", from: "m-ann", mine: false }) === "show");
check("my own lines never fold", lineView({ muted: ["me"], hidden: ["msg-3"] }, { id: "msg-3", from: "me", mine: true }) === "show");

/* ---- the report's body ---- */
const base = { msgId: "aaaaaaaa-111", reason: "harassment", note: "  again  ", text: "the words" };
const r1 = buildMessageReport({ ...base, includeText: false });
check("words not ticked: no text in the body", !("text" in r1) && !JSON.stringify(r1).includes("the words"));
check("the body's shape", JSON.stringify(Object.keys(r1).sort()) === JSON.stringify(["msg", "note", "reason"]) && r1.msg === "aaaaaaaa-111" && r1.note === "again");
const r2 = buildMessageReport({ ...base, includeText: true });
check("words ticked: the text goes", r2.text === "the words");
check("an unknown reason is 'other'", buildMessageReport({ ...base, reason: "whatever", includeText: false }).reason === "other");
check("ticked but blank: no text", !("text" in buildMessageReport({ ...base, text: "   ", includeText: true })));
check("long words are cut to the chat's limit", buildMessageReport({ ...base, text: "x".repeat(5000), includeText: true }).text?.length === MESSAGE_TEXT_MAX);
check("a long note is cut", buildMessageReport({ ...base, note: "n".repeat(900), includeText: false }).note.length === 500);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
