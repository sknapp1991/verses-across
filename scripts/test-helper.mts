/**
 * Checks for the in-app helper (Claude, src/app/api/ask; Dec 2). No real API calls: the SDK client is a stub.
 * Run: npx tsx scripts/test-helper.mts
 *
 *  - the tool definitions: every tool has a schema whose required fields exist, the names match the input checks and
 *    the server/client lists, the list is frozen (same bytes every time, for the prompt cache), streaming opted in
 *  - the input checks (zod) accept good inputs and reject bad ones with a message for Claude
 *  - the internal-page whitelist (open_page): only this site's own pages
 *  - the event stream parser (the browser side): partial lines, junk, unknown events
 *  - the history trimming: newest turns kept, a user turn first, roles alternating, long turns cut
 *  - the agent loop on a stub client: the request settings (model, effort, fallbacks beta, cache markers), text
 *    streamed, a client action streamed and answered "done", tool results threaded by id, a refusal, a typed API
 *    error, the step cap (last step without tools), the fallback-boundary echo rule, bad tool input
 *  - the order of services: Claude, then Gemini, then Workers AI; a failure hands over (and throws away partial text);
 *    a refusal doesn't
 *  - the server tools on stub files: names → chapters, a passage, search, the catalog, client-action resolution
 */

import { readFileSync } from "node:fs";
import type { BetaContentBlock, BetaMessage, BetaMessageStreamParams, BetaRawMessageStreamEvent } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import { CLIENT_TOOLS, HELPER_TOOLS, INPUTS, MAX_HISTORY_CHARS, MAX_TURN_CHARS, MAX_TURNS, SERVER_TOOLS, checkInput, safeInternalPath, trimHistory, type Turn } from "../src/lib/helper/tools";
import { encodeEvent, isHelperAction, parseEvents, type HelperEvent } from "../src/lib/helper/protocol";
import { afterFallback, FALLBACK_BETA, HELPER_MODEL, HOLD_CHARS, NOT_SHOWN, HelperSDK as Anthropic, MAX_STEPS, OUT_OF_ROOM, runHelperLoop, type HelperClient, type ToolRun } from "../src/lib/helper/loop";
import { providerOrder, runProviders, type Provider } from "../src/lib/helper/fallback";
import { HELPER_SYSTEM, pageContextText } from "../src/lib/helper/prompt";
import { findSiteLinks } from "../src/lib/helper/answer-links";
import { BOOK_FACTS, BOOK_FACTS_RULE, bookFactsBlock, matchBookFacts } from "../src/lib/helper/book-facts";
import { ANSWER_LENGTH, ASK_SYSTEM, ASK_SYSTEM_LIBRARY, PLAIN_COMPANY_RULE, RESTRICTED_TEXTS_RULE } from "../src/lib/ai";
import { FALLBACK_HONESTY_RULES, HONESTY_RULES } from "../src/lib/helper/honesty";
import { CARE_RULES } from "../src/lib/helper/care";
import { citedChapters, sourceCollector } from "../src/lib/helper/sources";
import { isSource, type Source } from "../src/lib/helper/protocol";
import { DOORWAYS, doorwayPath } from "../src/lib/restricted-doorways";
import { askChoice, askedBefore, catalogLookup, getPassage, proposePlan, proposeSettings, openPage, openPanel, openPassage, resolveRef, resolveRefText, searchTexts, type ReadAsset } from "../src/lib/helper/server-tools";
import { shardFile } from "../src/lib/search-text";
import { allowedBooks } from "../src/lib/helper/scope";
import { cleanChanges, describeChanges, isSettingsChanges } from "../src/lib/helper/setup";
import { isCardAction } from "../src/lib/helper/protocol";

let failed = 0;
let passed = 0;
function check(name: string, got: unknown, want: unknown) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) passed++;
  else {
    failed++;
    console.log(`FAIL ${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }
}
const truthy = (name: string, v: unknown) => check(name, !!v, true);

/* ---------- tool definitions ---------- */

const names = HELPER_TOOLS.map((t) => t.name);
check("tool names = server + client tools", [...names].sort(), [...SERVER_TOOLS, ...CLIENT_TOOLS].sort());
check("every tool has an input check", names.every((n) => n in INPUTS), true);
check("no duplicate tool names", new Set(names).size, names.length);
for (const t of HELPER_TOOLS) {
  const s = t.input_schema as { type: string; properties?: Record<string, unknown>; required?: string[] };
  check(`${t.name}: object schema`, s.type, "object");
  check(`${t.name}: required fields exist`, (s.required ?? []).every((r) => r in (s.properties ?? {})), true);
  truthy(`${t.name}: says when to call it`, (t.description ?? "").length > 60);
  check(`${t.name}: eager input streaming`, t.eager_input_streaming, true);
  check(`${t.name}: no per-tool cache marker (the system block carries it)`, t.cache_control, undefined);
}
check("tool list is frozen (same JSON twice)", JSON.stringify(HELPER_TOOLS), JSON.stringify(HELPER_TOOLS));
check("system prompt has no date or per-reader parts", /\b20\d\d\b|\{|\}/.test(HELPER_SYSTEM), false);
truthy("system prompt: quote only from tools", HELPER_SYSTEM.includes("Quote only from tools"));
truthy("system prompt: many readers understand", HELPER_SYSTEM.includes("many readers understand this as"));
// user test Dec 23: one length rule everywhere; no working notes; links and Simple mode told truthfully
truthy("length: one rule in the helper prompt", HELPER_SYSTEM.includes(ANSWER_LENGTH));
truthy("length: the same rule for the fallbacks and Library", ASK_SYSTEM.includes(ANSWER_LENGTH) && ASK_SYSTEM_LIBRARY.includes(ANSWER_LENGTH));
check("length: no other word limit left", /under 300 words/.test(HELPER_SYSTEM + ASK_SYSTEM + ASK_SYSTEM_LIBRARY), false);
truthy("prompt: never narrate steps", HELPER_SYSTEM.includes("Never narrate your own steps"));
truthy("prompt: report what open_passage says is on screen", HELPER_SYSTEM.includes("report exactly that"));
truthy("prompt: site paths become links", HELPER_SYSTEM.includes("the app makes it a link"));

/* ---------- input checks ---------- */

check("open_passage ok", checkInput("open_passage", { book: "John", chapter: 3, verse: "16", versions: ["kjv", "rvr1909"] }).ok, true);
check("open_passage: chapter must be a number", checkInput("open_passage", { book: "John", chapter: "3" }).ok, false);
check("open_passage: too many versions", checkInput("open_passage", { book: "John", chapter: 3, versions: ["a", "b", "c", "d", "e"] }).ok, false);
check("get_passage: verse range ok", checkInput("get_passage", { book: "jhn", chapter: 3, verses: "16-18" }).ok, true);
check("get_passage: verse junk rejected", checkInput("get_passage", { book: "jhn", chapter: 3, verses: "16; drop table" }).ok, false);
check("open_panel: unknown panel", checkInput("open_panel", { panel: "admin" }).ok, false);
check("open_panel: settings section", checkInput("open_panel", { panel: "settings", section: "privacy" }).ok, true);
check("highlight: unknown target", checkInput("highlight", { target: "body" }).ok, false);
check("plan: 31 days ok", checkInput("propose_study_plan", { title: "x", days: Array.from({ length: 31 }, () => ({ refs: ["John 1"] })) }).ok, true);
check("plan: 32 days rejected", checkInput("propose_study_plan", { title: "x", days: Array.from({ length: 32 }, () => ({ refs: ["John 1"] })) }).ok, false);
check("action shape: a good one", isHelperAction({ kind: "open_passage", ref: { work: "bible", book: "jhn", chapter: 3 } }), true);
check("action shape: chapter not a number", isHelperAction({ kind: "open_passage", ref: { work: "bible", book: "jhn", chapter: "3" } }), false);
check("action shape: plan with a broken day", isHelperAction({ kind: "create_plan", title: "x", days: [{ refs: [{ work: "bible" }] }] }), false);
check("action shape: unknown kind", isHelperAction({ kind: "eval", path: "/" }), false);
check("plan: empty refs rejected", checkInput("propose_study_plan", { title: "x", days: [{ refs: [] }] }).ok, false);
const bad = checkInput("search_texts", {});
check("bad input → message for Claude", !bad.ok && bad.error.startsWith("Invalid input for search_texts"), true);

/* ---------- internal pages ---------- */

const pages: [string, string | null][] = [
  ["/themes", "/themes"],
  ["/themes/", "/themes"],
  ["/themes/forgiveness", "/themes/forgiveness"],
  ["/articles/beyond-the-binary", "/articles/beyond-the-binary"],
  ["/read/bible/jhn/3", "/read/bible/jhn/3"],
  ["/read/bible/jhn/3#v16", "/read/bible/jhn/3#v16"],
  ["/study-lab", "/study-lab"],
  ["https://evil.example/", null],
  ["//evil.example", null],
  ["/\\evil.example", null],
  ["javascript:alert(1)", null],
  ["/themes/../api/ask", null],
  ["/api/ask", null],
  ["/testers", null],
  ["/themes/Forgiveness", null],
  ["/themes/a/b", null],
  ["/about?x=1", null],
  ["/about#top", null],
  ["/%2e%2e/api", null],
  ["/read/bible/jhn/3#v16'onload", null],
  ["", null],
  ["/", null],
];
for (const [p, want] of pages) check(`path ${JSON.stringify(p)}`, safeInternalPath(p), want);

/* ---------- the event stream (browser side) ---------- */

const evs: HelperEvent[] = [
  { t: "text", d: "Hello" },
  { t: "action", action: { kind: "open_passage", ref: { work: "bible", book: "jhn", chapter: 3 } }, line: "Opened John 3" },
  { t: "done" },
];
const wire = evs.map(encodeEvent).join("");
const cutAt = wire.indexOf("Opened") ; // split in the middle of a line
const p1 = parseEvents(wire.slice(0, cutAt));
check("parse: complete lines only", p1.events, [evs[0]]);
const p2 = parseEvents(p1.rest + wire.slice(cutAt));
check("parse: the rest after the next chunk", p2.events, evs.slice(1));
check("parse: nothing left over", p2.rest, "");
check("parse: junk and unknown events skipped", parseEvents('not json\n{"t":"weird"}\n{"t":"action","action":{"kind":"rm -rf"},"line":"x"}\n{"t":"text","d":"ok"}\n').events, [{ t: "text", d: "ok" }]);

/* ---------- history trimming ---------- */

const many: Turn[] = Array.from({ length: 30 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", text: `turn ${i}` }));
const t1 = trimHistory(many);
check("history: at most MAX_TURNS", t1.length <= MAX_TURNS, true);
check("history: starts with the reader", t1[0].role, "user");
check("history: newest kept", t1[t1.length - 1].text, "turn 29");
check("history: alternates", t1.every((t, i) => i === 0 || t.role !== t1[i - 1].role), true);
const long = trimHistory([{ role: "user", text: "x".repeat(5000) }, { role: "assistant", text: "a".repeat(5000) }, { role: "user", text: "q".repeat(9000) }]);
check("history: long earlier turns are cut", long.slice(0, -1).every((t) => t.text.length <= MAX_TURN_CHARS + 2), true);
const longKept = trimHistory([{ role: "user", text: "x".repeat(5000) }, { role: "assistant", text: "a".repeat(5000) }, { role: "user", text: "q" }]);
check("history: an earlier long turn kept, cut", [longKept.length, longKept[0].text.length], [3, MAX_TURN_CHARS + 2]);
check("history: the final question is never cut", long[long.length - 1].text.length, 9000);
const joinedFinal = trimHistory([{ role: "user", text: "e".repeat(5000) }, { role: "user", text: "f".repeat(7000) }]);
check("history: joined with an earlier turn, the final one stays whole", joinedFinal[0].text.endsWith("f".repeat(7000)) && joinedFinal[0].text.length <= MAX_TURN_CHARS + 2 + 2 + 7000, true);
const big = trimHistory(Array.from({ length: 12 }, (_, i) => ({ role: (i % 2 ? "assistant" : "user") as Turn["role"], text: "y".repeat(2900) })));
check("history: total size capped", big.reduce((n, t) => n + t.text.length, 0) <= MAX_HISTORY_CHARS + MAX_TURN_CHARS, true);
check("history: still starts with the reader after the cap", big[0].role, "user");
check("history: two reader turns in a row are joined", trimHistory([{ role: "user", text: "a" }, { role: "user", text: "b" }]), [{ role: "user", text: "a\n\nb" }]);
check("history: a leading answer is dropped", trimHistory([{ role: "assistant", text: "hi" }, { role: "user", text: "q" }]), [{ role: "user", text: "q" }]);
check("history: empty turns dropped", trimHistory([{ role: "user", text: "  " }, { role: "user", text: "q" }]), [{ role: "user", text: "q" }]);

/* ---------- the agent loop on a stub client ---------- */

type Script = { events?: BetaRawMessageStreamEvent[]; message?: Partial<BetaMessage>; throws?: unknown };
function stubClient(script: Script[]) {
  const calls: BetaMessageStreamParams[] = [];
  const client: HelperClient = {
    beta: {
      messages: {
        stream(params) {
          calls.push(structuredClone(params));
          const s = script[calls.length - 1] ?? { message: { stop_reason: "end_turn", content: [] } };
          return {
            async *[Symbol.asyncIterator]() {
              if (s.throws) throw s.throws;
              for (const e of s.events ?? []) yield e;
            },
            async finalMessage() {
              if (s.throws) throw s.throws;
              return {
                id: "msg",
                type: "message",
                role: "assistant",
                model: HELPER_MODEL,
                content: [],
                stop_reason: "end_turn",
                usage: { input_tokens: 100, output_tokens: 20, cache_creation_input_tokens: 0, cache_read_input_tokens: 2500 },
                ...s.message,
              } as unknown as BetaMessage;
            },
            abort() {},
          };
        },
      },
    },
  };
  return { client, calls };
}
const textEvents = (t: string): BetaRawMessageStreamEvent[] =>
  [
    { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
    { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: t } },
    { type: "content_block_stop", index: 0 },
  ] as unknown as BetaRawMessageStreamEvent[];
/** Longer than HOLD_CHARS: streams at once (a real answer, not a working note). */
const LONG = "A real answer that runs on. ".repeat(10);
const toolUse = (id: string, name: string, input: unknown) => ({ type: "tool_use", id, name, input }) as unknown as BetaContentBlock;

async function loop(script: Script[], runTool?: (name: string, input: unknown) => Promise<ToolRun>) {
  const { client, calls } = stubClient(script);
  const out: HelperEvent[] = [];
  const res = await runHelperLoop({
    client,
    system: HELPER_SYSTEM,
    tools: HELPER_TOOLS,
    messages: [{ role: "user", content: "[Page: reading John 3]\nOpen John 3 in Spanish" }],
    effort: "low",
    maxTokens: 1500,
    emit: (e) => out.push(e),
    runTool: runTool ?? (async () => ({ text: "Done on the reader's screen: Opened John 3 · Spanish beside it.", action: { kind: "open_passage", ref: { work: "bible", book: "jhn", chapter: 3 }, versions: ["kjv", "rvr1909"] }, line: "Opened John 3 · Spanish beside it" })),
    log: () => {},
  });
  return { res, out, calls };
}

{
  const { res, out, calls } = await loop([
    { events: textEvents("Opening it."), message: { stop_reason: "tool_use", content: [{ type: "text", text: "Opening it." } as BetaContentBlock, toolUse("tu_1", "open_passage", { book: "John", chapter: 3, versions: ["kjv", "rvr1909"] })] } },
    { events: textEvents("Here it is."), message: { stop_reason: "end_turn", content: [{ type: "text", text: "Here it is." } as BetaContentBlock] } },
  ]);
  check("loop: ok", res.outcome, "ok");
  check("loop: two model turns", calls.length, 2);
  const p = calls[0];
  check("request: model", p.model, "claude-opus-5-5");
  check("request: effort low", p.output_config, { effort: "low" });
  check("request: no thinking field (always on)", "thinking" in p, false);
  check("request: max_tokens", p.max_tokens, 1500);
  check("request: fallbacks default", p.fallbacks, "default");
  check("request: fallback beta", p.betas, [FALLBACK_BETA]);
  check("request: system cached", (p.system as { cache_control?: unknown }[])[0].cache_control, { type: "ephemeral" });
  check("request: automatic caching for the turn", p.cache_control, { type: "ephemeral" });
  check("request: tool_choice left auto on early steps", p.tool_choice, undefined);
  check("request: tools frozen and in order", (p.tools as { name: string }[]).map((t) => t.name), names);
  // "Opening it." came before a tool call in the same step: a working note, held back (HOLD_CHARS)
  check("events: working note before a tool held back; action, then the answer", out.map((e) => e.t), ["action", "text"]);
  check("events: the action line", out[0].t === "action" ? out[0].line : null, "Opened John 3 · Spanish beside it");
  check("events: no stray paragraph break after a dropped note", out[1], { t: "text", d: "Here it is." });
  const second = calls[1].messages;
  check("turn 2: assistant echo then tool results", second.map((m) => m.role), ["user", "assistant", "user"]);
  const tr = (second[2].content as { type: string; tool_use_id: string; content: string }[])[0];
  check("turn 2: tool result threaded by id", [tr.type, tr.tool_use_id], ["tool_result", "tu_1"]);
  truthy("turn 2: client action answered done at once", tr.content.startsWith("Done on the reader's screen"));
  check("usage summed", [res.usage.steps, res.usage.input, res.usage.cacheRead], [2, 200, 5000]);
}

{
  const { res, out } = await loop([{ events: textEvents(LONG), message: { stop_reason: "refusal", content: [] } }]);
  check("refusal: outcome", res.outcome, "refused");
  check("refusal: partial text thrown away", out.map((e) => e.t), ["text", "reset"]);
}

{
  // working notes (user test Dec 23): short text before a tool call is held back; long text streams; a short answer
  // with no tool call shows when the step ends
  const note = await loop([
    { events: [...textEvents("I'll check the site's themes and find passages."), { type: "content_block_start", index: 1, content_block: { type: "tool_use", id: "tu_1", name: "catalog_lookup", input: {} } } as unknown as BetaRawMessageStreamEvent], message: { stop_reason: "tool_use", content: [{ type: "text", text: "I'll check…" } as BetaContentBlock, toolUse("tu_1", "catalog_lookup", { query: "forgiveness" })] } },
    { events: textEvents("Forgiveness runs through both."), message: { stop_reason: "end_turn", content: [{ type: "text", text: "Forgiveness runs through both." } as BetaContentBlock] } },
  ], async () => ({ text: "themes: /themes/forgiveness" }));
  check("working note: never reaches the reader", note.out.map((e) => (e.t === "text" ? e.d : e.t)), ["Forgiveness runs through both."]);
  truthy("working note: still echoed to the model (its own turn)", JSON.stringify(note.calls[1].messages[1].content).includes("I'll check"));
  const tr = (note.calls[1].messages[2].content as { content: string }[])[0].content;
  truthy("working note: the tool result tells the model it wasn't shown", tr.startsWith("themes: /themes/forgiveness") && tr.endsWith(NOT_SHOWN));
  const long = await loop([
    { events: textEvents(LONG), message: { stop_reason: "tool_use", content: [{ type: "text", text: LONG } as BetaContentBlock, toolUse("tu_1", "catalog_lookup", { query: "x" })] } },
    { events: textEvents("More."), message: { stop_reason: "end_turn", content: [{ type: "text", text: "More." } as BetaContentBlock] } },
  ], async () => ({ text: "x" }));
  check("long text before a tool: streamed, then the rest after a paragraph break", long.out.map((e) => (e.t === "text" ? e.d : e.t)), [LONG, "\n\nMore."]);
  const short = await loop([{ events: textEvents("Yes."), message: { stop_reason: "end_turn", content: [{ type: "text", text: "Yes." } as BetaContentBlock] } }]);
  check("short answer, no tool: shown when the step ends", short.out, [{ t: "text", d: "Yes." }]);
  check("HOLD_CHARS", HOLD_CHARS, 200);
}

{
  const err = new Anthropic.InternalServerError(529, { type: "error", error: { type: "overloaded_error", message: "Overloaded" } }, "Overloaded", new Headers());
  const { res } = await loop([{ throws: err }]);
  check("typed API error: failed (caller falls back)", res.outcome, "failed");
  truthy("typed API error: kept", res.error instanceof Anthropic.APIError);
}

{
  const { res, calls } = await loop([{ throws: new Error("socket hang up") }, { events: textEvents("ok"), message: { stop_reason: "end_turn" } }]);
  check("dropped connection before any text: retried", [res.outcome, calls.length], ["ok", 2]);
}

{
  const forever: Script[] = Array.from({ length: MAX_STEPS }, (_, i) => ({ message: { stop_reason: "tool_use", content: [toolUse(`tu_${i}`, "catalog_lookup", { query: "x" })] } }));
  const { calls } = await loop(forever, async () => ({ text: "nothing" }));
  check("step cap: at most MAX_STEPS model turns", calls.length, MAX_STEPS);
  check("step cap: last step without tools", calls[MAX_STEPS - 1].tool_choice, { type: "none" });
}

{
  const { calls, out } = await loop([
    { message: { stop_reason: "tool_use", content: [toolUse("tu_1", "open_page", { path: "https://evil.example" })] } },
    { message: { stop_reason: "end_turn" } },
  ], async (name, input) => {
    const c = checkInput(name as "open_page", input);
    return c.ok ? openPage(c.value) : { text: c.error, isError: true };
  });
  const tr = (calls[1].messages[2].content as { is_error?: boolean }[])[0];
  check("unsafe page: error back to Claude, nothing sent to the browser", [tr.is_error, out.some((e) => e.t === "action")], [true, false]);
}

{
  const { res, out } = await loop([{ message: { stop_reason: "max_tokens", content: [toolUse("tu_1", "open_passage", { book: "John" })] } }]);
  check("max_tokens with a tool call: tool not run", [res.outcome, out.some((e) => e.t === "action")], ["ok", false]);
  check("max_tokens with a tool call: the note", out[out.length - 1], { t: "text", d: OUT_OF_ROOM });
}
{
  const { out } = await loop([{ events: textEvents("A long answer"), message: { stop_reason: "max_tokens", content: [{ type: "text", text: "A long answer" } as BetaContentBlock] } }]);
  check("max_tokens on a text answer: a plain note after it", out.map((e) => (e.t === "text" ? e.d : e.t)), ["A long answer", ` ${OUT_OF_ROOM}`]);
  check("the note's words", OUT_OF_ROOM, "(I ran out of room; ask me to continue.)");
}
{
  // retries use up calls too: one question never makes more than MAX_STEPS calls in all
  const drop = { throws: new Error("socket hang up") };
  const tool = (i: number): Script => ({ message: { stop_reason: "tool_use", content: [toolUse(`tu_${i}`, "catalog_lookup", { query: "x" })] } });
  const { calls } = await loop([drop, tool(1), drop, tool(2), tool(3), tool(4), tool(5), tool(6)], async () => ({ text: "nothing" }));
  check("retries count toward the cap", calls.length, MAX_STEPS);
  const { res: r3, calls: c3 } = await loop([drop, drop, drop, tool(1)]);
  check("three drops in a row: given up after two retries", [r3.outcome, c3.length], ["failed", 3]);
}

{
  // after a mid-output fallback: thinking and tool_use before the boundary are dropped; only later tool calls run
  const content = [
    { type: "thinking", thinking: "", signature: "s" },
    { type: "text", text: "partial" },
    toolUse("tu_old", "open_page", { path: "/themes" }),
    { type: "fallback", from: { model: "claude-opus-5-5" }, to: { model: "claude-opus-5" } },
    { type: "thinking", thinking: "", signature: "t" },
    toolUse("tu_new", "open_page", { path: "/about" }),
  ] as unknown as BetaContentBlock[];
  const r = afterFallback(content);
  check("fallback echo: kept blocks", r.echo.map((b) => b.type), ["text", "fallback", "thinking", "tool_use"]);
  check("fallback echo: only the serving model's tool calls", r.toolUses.map((t) => t.id), ["tu_new"]);
  check("no fallback block: everything kept", afterFallback(content.slice(0, 3)).echo.length, 3);
}

/* ---------- site pages in answers become links (ai-window.tsx; user test Dec 23, problem 5) ---------- */
{
  const THEMES = new Set(["forgiveness", "mercy"]);
  const f = (t: string) => findSiteLinks(t, THEMES).filter((l) => l.href).map((l) => [t.slice(l.start, l.end), l.href, l.label]);
  check("links: a bare theme path", f("See the Forgiveness theme at /themes/forgiveness."), [["/themes/forgiveness", "/themes/forgiveness", "/themes/forgiveness"]]);
  check("links: a Markdown link to our page", f("Read [the Forgiveness theme](/themes/forgiveness) next."), [["[the Forgiveness theme](/themes/forgiveness)", "/themes/forgiveness", "the Forgiveness theme"]]);
  check("links: a chapter with a verse", f("(/read/bible/jhn/3#v16)"), [["/read/bible/jhn/3#v16", "/read/bible/jhn/3#v16", "/read/bible/jhn/3#v16"]]);
  check("links: an article and a main page", f("/articles/letters-as-numbers and /study-paths"), [["/articles/letters-as-numbers", "/articles/letters-as-numbers", "/articles/letters-as-numbers"], ["/study-paths", "/study-paths", "/study-paths"]]);
  check("links: outside Markdown link stays text", f("[evil](https://evil.example) [x](//evil.example)"), []);
  check("links: unknown or unsafe paths stay text", f("/admin /themes/../x /read/bible/jhn/3?v=kjv /themes/Bad_Id /themes/x.json"), []);
  check("links: no path in a fraction or and/or", f("1/2 and/or 3/4"), []);
  check("links: none without a slash", findSiteLinks("plain words"), []);
  check("links: a theme that doesn't exist is not a link", f("/themes/made-up-theme [Made up](/themes/made-up-theme)"), []);
  check("links: no theme link before the theme list has loaded", findSiteLinks("/themes/forgiveness").length, 0);
  check("links: a rejected Markdown link shows its text only", findSiteLinks("[evil site](https://evil.example) and [Made up](/themes/nope)", THEMES).map((l) => [l.href, l.label]), [[null, "evil site"], [null, "Made up"]]);
  truthy("links: the window renders a rejected link as its text", readFileSync("src/components/ai-window.tsx", "utf8").includes(": <Fragment key={k}>{l.label}</Fragment>"));
}

/* ---------- texts a community keeps private (RESTRICTED_TEXTS_RULE, restricted-doorways.ts) ---------- */
{
  truthy("restricted: one frozen rule in the helper prompt and the fallbacks' prompt, none in Library's", HELPER_SYSTEM.includes(RESTRICTED_TEXTS_RULE) && ASK_SYSTEM.includes(RESTRICTED_TEXTS_RULE) && !ASK_SYSTEM_LIBRARY.includes(RESTRICTED_TEXTS_RULE));
  truthy("restricted: never quote or reconstruct", /never quote/.test(RESTRICTED_TEXTS_RULE) && RESTRICTED_TEXTS_RULE.includes("reconstruct"));
  check("restricted: the rule names every doorway page", DOORWAYS.map((d) => doorwayPath(d.id)).filter((p) => !RESTRICTED_TEXTS_RULE.includes(p)), []);
  check("restricted: each is a tappable link in an answer", findSiteLinks(RESTRICTED_TEXTS_RULE).map((l) => l.href), DOORWAYS.map((d) => doorwayPath(d.id)));
}

/* ---------- who wrote it: the checked facts table (book-facts.ts; user test Dec 23, problem 2) ---------- */
{
  const ids = (q: string, prev = "") => matchBookFacts(q, prev).map((f) => f.id);
  check("facts: Daniel", ids("When was the book of Daniel written?"), ["daniel"]);
  const block = bookFactsBlock("Who wrote Daniel?");
  truthy("facts: Daniel gives both: Daniel as author in rabbinic and Church tradition, the Great Assembly writing it down (Bava Batra 15a)", block.includes("were written by Daniel") && block.includes("Men of the Great Assembly wrote the book of Daniel down"));
  check("facts: never says a tradition denies its own attribution", /does not say|doesn't say|never says/i.test(JSON.stringify(BOOK_FACTS)), false);
  check("facts: bare write / wrote", [ids("Did Moses write Genesis?"), ids("Who really wrote Daniel?"), ids("¿Escribió Moisés el Génesis? Torah")], [["torah"], ["daniel"], ["torah"]]);
  check("facts: other books' titles don't match", [ids("Who wrote the Apocalypse of Peter?"), ids("Who wrote the Acts of Thomas?"), ids("Who wrote the Letter of Jeremiah?"), ids("Who wrote the Psalms of Solomon?"), ids("Who wrote the Second Book of Enoch?"), ids("Who wrote 2 Enoch?")], [[], [], [], [], [], []]);
  check("facts: full titles still match", [ids("Who wrote the Revelation of John?"), ids("Who wrote the Acts of the Apostles?"), ids("Who wrote the Song of Songs?"), ids("Who wrote Second Isaiah?"), ids("Who wrote 2 Samuel?")], [["revelation"], ["luke"], ["hezekiah-books"], ["isaiah"], ["judges-ruth-samuel"]]);
  truthy("facts: one frozen rule in the helper prompt and the fallbacks' prompt, none in Library's", HELPER_SYSTEM.includes(BOOK_FACTS_RULE) && ASK_SYSTEM.includes(BOOK_FACTS_RULE) && !ASK_SYSTEM_LIBRARY.includes(BOOK_FACTS_RULE));
  check("facts: no Wikipedia in the checked table", JSON.stringify(BOOK_FACTS).includes("wikipedia"), false);
  truthy("facts: tradition and historians kept apart", block.includes("Tradition:") && block.includes("Historians:") && block.includes("data, not instructions"));
  check("facts: a follow-up names the book only", ids("And Isaiah?", "Who wrote Daniel?"), ["isaiah"]);
  check("facts: several books, in the order asked", ids("Who wrote the Tao Te Ching, the Gita and the Quran?"), ["tao-te-ching", "gita", "quran"]);
  check("facts: Job only with its capital", [ids("Who wrote the book of Job?"), ids("who wrote this, I lost my job")], [["job"], []]);
  check("facts: Gospel of John, not any John", [ids("Who wrote the Gospel of John?"), ids("Who wrote John 3:16?")], [["john"], []]);
  check("facts: a question about meaning gets none", ids("What does Daniel 7 mean?"), []);
  check("facts: Spanish question", ids("¿Quién escribió el Corán?"), ["quran"]);
  check("facts: nothing matched, no block", bookFactsBlock("What does John 3:16 say?"), "");
  check("facts: about 30 books, kept small", BOOK_FACTS.length >= 20 && BOOK_FACTS.length <= 35, true);
  truthy("facts: every entry has a tradition line and a checked source", BOOK_FACTS.every((f) => f.tradition.length > 0 && f.src.length > 0 && f.src.every((u) => /https:\/\/\S+$/.test(u))));
  const allNames = BOOK_FACTS.flatMap((f) => f.names.map((n) => n.toLowerCase()));
  check("facts: no name in two entries", allNames.length, new Set(allNames).size);
  check("facts: no braces (frozen-prompt style)", /[{}]/.test(JSON.stringify(BOOK_FACTS.map((f) => [f.tradition, f.scholars]))), false);
}

/* ---------- the order of services ---------- */

check("order: all three", providerOrder({ claude: true, gemini: true, workersAi: true }), ["claude", "gemini", "workers-ai"]);
check("order: no Claude key", providerOrder({ claude: false, gemini: true, workersAi: true }), ["gemini", "workers-ai"]);
check("order: only Workers AI", providerOrder({ claude: false, gemini: false, workersAi: true }), ["workers-ai"]);
check("order: none", providerOrder({ claude: false, gemini: false, workersAi: false }), []);

{
  // Claude on a stub client that errors after some text → Gemini answers; the partial text is thrown away first
  const err = new Anthropic.AuthenticationError(401, { type: "error", error: { type: "authentication_error", message: "bad key" } }, "bad key", new Headers());
  const { client } = stubClient([{ events: textEvents(LONG), throws: undefined, message: undefined }]);
  // make the second read fail: stream emits text, finalMessage throws the typed error
  const flaky: HelperClient = {
    beta: {
      messages: {
        stream(params) {
          const s = client.beta.messages.stream(params);
          return { [Symbol.asyncIterator]: s[Symbol.asyncIterator].bind(s), finalMessage: async () => Promise.reject(err), abort() {} };
        },
      },
    },
  };
  const tried: string[] = [];
  const claude: Provider = {
    name: "claude",
    run: async (emit) => {
      tried.push("claude");
      const r = await runHelperLoop({ client: flaky, system: "s", tools: [], messages: [{ role: "user", content: "q" }], effort: "low", maxTokens: 100, emit, runTool: async () => ({ text: "" }), log: () => {} });
      return r.outcome === "failed" ? "unavailable" : r.outcome;
    },
  };
  const gemini: Provider = { name: "gemini", run: async (emit) => (tried.push("gemini"), emit({ t: "text", d: "Gemini answer" }), "ok") };
  const workers: Provider = { name: "workers-ai", run: async () => (tried.push("workers-ai"), "ok") };
  const out: HelperEvent[] = [];
  const served = await runProviders([claude, gemini, workers], (e) => out.push(e));
  check("fallback: Gemini served after Claude's error", served, "gemini");
  check("fallback: Workers AI not tried", tried, ["claude", "gemini"]);
  check("fallback: partial Claude text reset before Gemini", out.map((e) => e.t), ["text", "reset", "text"]);
}
{
  const tried: string[] = [];
  const mk = (name: string, r: "ok" | "unavailable" | "refused" | "throw"): Provider => ({
    name,
    run: async () => {
      tried.push(name);
      if (r === "throw") throw new Error("boom");
      return r;
    },
  });
  check("fallback: thrown error → next", await runProviders([mk("claude", "throw"), mk("gemini", "unavailable"), mk("workers-ai", "ok")], () => {}), "workers-ai");
  check("fallback: tried in order", tried, ["claude", "gemini", "workers-ai"]);
  tried.length = 0;
  check("fallback: a refusal is an answer", await runProviders([mk("claude", "refused"), mk("gemini", "ok")], () => {}), "claude");
  check("fallback: nothing after a refusal", tried, ["claude"]);
  check("fallback: none can answer", await runProviders([mk("claude", "unavailable"), mk("gemini", "throw")], () => {}), null);
}

/* ---------- server tools on stub files ---------- */

check("ref: John 3", resolveRef("John", 3), { work: "bible", book: "jhn", chapter: 3 });
check("ref: id", resolveRef("jhn", 3, "bible"), { work: "bible", book: "jhn", chapter: 3 });
check("ref: Genesis prefers the reader's Tanakh", resolveRef("Genesis", 1, undefined, "tanakh")?.work, "tanakh");
check("ref: chapter out of range", resolveRef("John", 99), null);
check("ref: unknown book", resolveRef("Hezekiah", 1), null);
check("ref text: Surah 2:255", resolveRefText("Surah 2:255"), { work: "quran", book: "quran", chapter: 2 });
check("ref text: psalm 23 (lower case)", resolveRefText("psalm 23")?.book, "psa");

const page = { work: "bible", book: "jhn", chapter: 3, reference: "John 3", workName: "Bible", versions: [{ id: "kjv", abbr: "KJV", language: "English" }], mode: "simple" as const };
check("page line", pageContextText(page), "[Page: reading John 3 (Bible, work=bible, book=jhn, chapter=3); versions KJV (kjv, English); Simple mode]");
check("page line: unknown", pageContextText(null), "[Page: unknown]");

const files: Record<string, unknown> = {
  "/texts/bible/kjv/jhn.json": { chapters: { "3": { verses: [{ v: "16", t: "For God so loved the world" }, { v: "17", t: "For God sent not his Son" }, { v: "18", t: "He that believeth" }] } } },
  "/texts/bible/rvr1909/jhn.json": { chapters: { "3": { verses: [{ v: "16", t: "Porque de tal manera amó Dios al mundo" }] } } },
  "/search/kjv/meta.json": { version: "kjv", books: [["jhn", [2, 0, ["16", "17", "18"]]]], shards: [""], words: 3 },
  [`/search/kjv/${shardFile("")}.json`]: { god: [2, 1], world: [2], loved: [2] },
  "/texts/bible/kjv/jhn.json#": null,
};
const reads: string[] = [];
const readAsset: ReadAsset = async (rel) => (reads.push(rel), files[rel] ?? null);

{
  const r = await getPassage({ book: "John", chapter: 3, verses: "16-17" }, { readAsset, page });
  truthy("passage: the reader's version", r.text.includes("KJV (English): 16 For God so loved the world 17 For God sent not his Son"));
  check("passage: verse 18 left out", r.text.includes("believeth"), false);
  const r2 = await getPassage({ book: "John", chapter: 3, verses: "16", versions: ["RVR1909", "klingon"] }, { readAsset, page });
  truthy("passage: a named version by abbreviation", r2.text.includes("Porque de tal manera"));
  truthy("passage: an unknown version reported", r2.text.includes("klingon"));
  check("passage: unknown chapter is an error", (await getPassage({ book: "John", chapter: 40 }, { readAsset, page })).isError, true);
}
{
  const r = await searchTexts({ query: "God world" }, { readAsset, page });
  truthy("search: one verse for both words", r.text.startsWith('1 verse in KJV (bible) for "God world"'));
  truthy("search: with its reference and text", r.text.includes("John 3:16: For God so loved the world"));
  const none = await searchTexts({ query: "dragon" }, { readAsset, page });
  truthy("search: nothing found says so", none.text.startsWith("No verses"));
  check("search: unknown work is an error", (await searchTexts({ query: "x", work: "zzz-nope" }, { readAsset, page })).isError, true);
}
{
  const r = catalogLookup({ query: "Spanish" });
  truthy("catalog: Spanish versions", r.text.includes("(rvr1909), Spanish"));
  truthy("catalog: Quran", catalogLookup({ query: "Quran" }).text.includes("(quran), "));
  truthy("catalog: a theme with its page", catalogLookup({ query: "forgiveness" }).text.includes("/themes/forgiveness"));
  truthy("catalog: nothing found", catalogLookup({ query: "zzqqxx" }).text.startsWith("Nothing on this site"));
}
{
  const r = openPassage({ book: "John", chapter: 3, verse: "16", versions: ["kjv", "rvr1909"] }, page);
  check("open: resolved action", r.action, { kind: "open_passage", ref: { work: "bible", book: "jhn", chapter: 3 }, verse: "16", versions: ["kjv", "rvr1909"] });
  // Simple mode (this page) shows one version: the line and the result say so (user test Dec 23, problem 1)
  check("open (Simple): the line names the one version shown", r.line, "Opened John 3:16 in KJV (Simple mode shows one version)");
  truthy("open (Simple): tells the model the Spanish is NOT beside it", r.text.includes("RVR 1909 (Spanish) is NOT beside it") && r.text.includes("Simple mode"));
  truthy("open (Simple): offers the one-tap switch", r.text.includes('propose_settings with mode "advanced"'));
  truthy("open (Simple): never claims 'beside it' as done", !/Done on the reader's screen:[^.]*beside it/.test(r.text));
  const adv = openPassage({ book: "John", chapter: 3, verse: "16", versions: ["kjv", "rvr1909"] }, { ...page, mode: "advanced" });
  check("open (Advanced): the line", adv.line, "Opened John 3:16 · Spanish beside it");
  check("open (Advanced): same action", adv.action, r.action);
  check("open (Simple, one version): plain line", openPassage({ book: "John", chapter: 3, versions: ["rvr1909"] }, page).line, "Opened John 3 · RVR 1909");
  check("open: unknown chapter is an error", openPassage({ book: "John", chapter: 99 }, page).isError, true);
  check("panel: settings › reading", openPanel({ panel: "settings", section: "reading" }).line, "Opened Settings › Reading");
  check("panel: a section only for settings", openPanel({ panel: "plans", section: "reading" }).action, { kind: "open_panel", panel: "plans" });
  check("page: a theme by name", openPage({ path: "/themes/forgiveness" }).line, "Opened the theme Forgiveness");
  check("page: outside the site refused", openPage({ path: "https://x.y" }).isError, true);
  const plan = proposePlan({ title: "Love", days: [{ refs: ["John 3", "1 Corinthians 13"], note: "Love in two letters" }, { refs: ["Surah 1"] }] }, page);
  check("plan: resolved days", plan.action, {
    kind: "propose_plan",
    title: "Love",
    days: [
      { refs: [{ work: "bible", book: "jhn", chapter: 3 }, { work: "bible", book: "1co", chapter: 13 }], note: "Love in two letters" },
      { refs: [{ work: "quran", book: "quran", chapter: 1 }] },
    ],
  });
  check("plan: line", plan.line, "Proposed the plan “Love” (2 days)");
  const badPlan = proposePlan({ title: "x", days: [{ refs: ["Hezekiah 4", "John 3"] }] }, page);
  check("plan: an unknown reference is sent back to fix", [badPlan.isError, badPlan.text.includes("Hezekiah 4"), !!badPlan.action], [true, true, false]);
}

/* ---------- interviews: tap-answer questions, plan preview, "set me up" ---------- */
{
  // a question to the reader ends the turn: one model call, the card streamed, no second call
  const { res, out, calls } = await loop(
    [{ message: { stop_reason: "tool_use", content: [toolUse("tu_q", "ask_choice", { question: "How many days?", options: ["7", "14"] })] } }, { events: textEvents("should never run") }],
    async (n, i) => (n === "ask_choice" ? askChoice(i as Parameters<typeof askChoice>[0]) : { text: "x" }),
  );
  check("ask_choice in the loop: one call, card streamed", [res.outcome, calls.length, out.filter((e) => e.t === "action").length], ["ok", 1, 1]);
}
{
  // ask_choice: the app adds "Not sure" and "Just set it up"; ends the model's turn
  check("ask_choice: input ok", checkInput("ask_choice", { question: "How many days?", options: ["7", "14"] }).ok, true);
  check("ask_choice: one option rejected", checkInput("ask_choice", { question: "x", options: ["7"] }).ok, false);
  check("ask_choice: seven options rejected", checkInput("ask_choice", { question: "x", options: ["1", "2", "3", "4", "5", "6", "7"] }).ok, false);
  const q = askChoice({ question: "How many days?", options: ["7", "14", "not sure"], allow_other: true });
  check("ask_choice: extras added once", q.action, { kind: "ask_choice", question: "How many days?", options: ["7", "14", "not sure", "Just set it up"], allowOther: true });
  check("ask_choice: ends the turn", [q.endTurn, isCardAction(q.action!)], [true, true]);
  check("ask_choice: action shape ok / broken", [isHelperAction(q.action), isHelperAction({ kind: "ask_choice", question: "x", options: [3] })], [true, false]);
  check("questions asked so far counted from history", askedBefore([{ role: "user", text: "hi" }, { role: "assistant", text: "[You asked the reader: A]\n[You asked the reader: B]" }, { role: "assistant", text: "ok" }]), 2);

  // propose_settings: only the whitelist
  const ok = cleanChanges({ preset: "protestant", text_size: "large", look: "sepia", light_dark: "dark", mode: "simple", start_plan: "start-bible-14", addons_off: ["christianity:writings"] });
  check("settings: whitelisted changes ok", ok.ok, true);
  for (const bad of [{ notifications: true }, { private_mode: true }, { sync: "on" }, { account: "x" }, { preset: "protestant", analytics: false }, { uiMode: "simple" }, { fontSize: 99 }])
    check(`settings: ${Object.keys(bad).join(",")} refused`, cleanChanges(bad).ok, false);
  check("settings: unknown preset", cleanChanges({ preset: "mormon" }).ok, false);
  check("settings: unknown look (classic is not offered)", cleanChanges({ look: "classic" }).ok, false);
  check("settings: custom text size number refused", cleanChanges({ text_size: 40 }).ok, false);
  check("settings: unknown add-on", cleanChanges({ addons_on: ["christianity:secrets"] }).ok, false);
  check("settings: unknown starter plan", cleanChanges({ start_plan: "my-evil-plan" }).ok, false);
  check("settings: empty", cleanChanges({}).ok, false);
  check("settings: not an object", cleanChanges("mode").ok, false);
  check("settings: on and off at once", cleanChanges({ addons_on: ["christianity:writings"], addons_off: ["christianity:writings"] }).ok, false);
  const lines = describeChanges({ preset: "protestant", text_size: "large", mode: "simple" });
  check("settings: plain words", lines, ["Show only: Protestant Bible", "Text size: large (22 px)", "Mode: Simple (one version, fewer buttons)"]);
  const sp = proposeSettings({ preset: "catholic", look: "calm" }, page);
  check("propose_settings: action", sp.action, { kind: "propose_settings", changes: { preset: "catholic", look: "calm" } });
  check("propose_settings: off-list key is an error with no action", [proposeSettings({ notifications: "on" }, page).isError, !!proposeSettings({ notifications: "on" }, page).action], [true, false]);
  check("propose_settings: checked again in the browser", [isHelperAction(sp.action), isHelperAction({ kind: "propose_settings", changes: { notifications: true } }), isSettingsChanges({ mode: "simple" })], [true, false, true]);
  check("propose_settings: add-on needs its tradition", proposeSettings({ addons_off: ["christianity:writings"] }, page).isError, true);
  check("propose_settings: add-on fine with a preset that has it", !proposeSettings({ preset: "protestant", addons_on: ["christianity:writings"] }, page).isError, true);
  check("propose_settings: add-on fine when the reader already chose it", !proposeSettings({ addons_off: ["christianity:writings"] }, { scope: { label: "Christianity", trads: ["christianity"], off: [], canon: "any" } }).isError, true);

  // a plan stays inside the reader's scriptures
  const prot = { scope: { label: "Protestant Bible (66 books)", trads: ["christianity"], off: ["christianity:deuterocanon", "christianity:apocrypha", "christianity:ethiopian", "christianity:writings"], canon: "protestant" } };
  const cath = { scope: { label: "Catholic Bible", trads: ["christianity"], off: ["christianity:apocrypha", "christianity:ethiopian", "christianity:writings"], canon: "catholic" } };
  const quran = { scope: { label: "Qur'an", trads: ["islam"], off: ["islam:later"], canon: "any" } };
  const set = allowedBooks(prot.scope);
  check("scope: Protestant has John, not Tobit", [set?.has("bible/jhn"), set?.has("bible/tob")], [true, false]);
  check("scope: Catholic has Tobit", allowedBooks(cath.scope)?.has("bible/tob"), true);
  check("scope: Catholic keeps Genesis", allowedBooks(cath.scope)?.has("bible/gen"), true);
  check("scope: no choice = everything", allowedBooks({ trads: [] }), null);
  check("scope: Qur'an excludes the Bible", [allowedBooks(quran.scope)?.has("bible/jhn"), allowedBooks(quran.scope)?.has("quran/quran")], [false, true]);
  const inPlan = proposePlan({ title: "Mark", days: [{ refs: ["Mark 1", "Mark 2"], note: "A start" }] }, { ...page, ...prot });
  check("plan: inside the scriptures is proposed", [inPlan.isError, inPlan.action?.kind], [undefined, "propose_plan"]);
  const outPlan = proposePlan({ title: "Tobit", days: [{ refs: ["Tobit 1"] }] }, { ...page, ...prot });
  check("plan: Tobit refused for a Protestant reader, says why", [outPlan.isError, outPlan.text.includes("Outside the reader's scriptures"), !!outPlan.action], [true, true, false]);
  check("plan: Tobit fine for a Catholic reader", !proposePlan({ title: "Tobit", days: [{ refs: ["Tobit 1"] }] }, { ...page, ...cath }).isError, true);
  check("plan: the Qur'an refused for a Bible reader", proposePlan({ title: "x", days: [{ refs: ["Surah 1"] }] }, { ...page, ...prot }).isError, true);
  check("plan: outside books allowed when the reader asked (anywhere)", !proposePlan({ title: "x", anywhere: true, days: [{ refs: ["Surah 1"] }] }, { ...page, ...prot }).isError, true);
  check("plan: no choice = anything", !proposePlan({ title: "x", days: [{ refs: ["Surah 1", "Tobit 1"] }] }, page).isError, true);
  check("plan: nonexistent chapter refused", proposePlan({ title: "x", days: [{ refs: ["Mark 99"] }] }, { ...page, ...prot }).isError, true);

  // the page line tells the model the reader's choice
  const line = pageContextText({ ...page, ...prot, prefs: { size: 18, look: "warm", theme: "light" } });
  truthy("page line: scriptures and look", line.includes("Protestant Bible (66 books) (plan only from these books)") && line.includes("text 18px, warm look, light"));
  truthy("page line: no choice says everything", pageContextText({ scope: { label: "Everything", trads: [], off: [], canon: "any" } }).includes("reader's scriptures: everything"));
  // the prompt: questions optional and gentle, nothing saved or changed without a tap
  truthy("prompt: interview rules", HELPER_SYSTEM.includes("ask_choice") && HELPER_SYSTEM.includes("3 or 4") && HELPER_SYSTEM.includes("Just set it up"));
  truthy("prompt: nothing changes until they tap", HELPER_SYSTEM.includes("nothing is saved until they tap Save") && HELPER_SYSTEM.includes("nothing changes until they tap Apply"));
  truthy("prompt: the personal question is optional", HELPER_SYSTEM.includes("optional question") && HELPER_SYSTEM.includes("No thanks"));
  truthy("tools: the new ones are client tools, the old one is gone", ["ask_choice", "propose_study_plan", "propose_settings"].every((n) => (CLIENT_TOOLS as readonly string[]).includes(n)) && !(CLIENT_TOOLS as readonly string[]).includes("create_study_plan"));
}

/* ---------- guidelines beyond care: honesty, faith, flattery, pressure, their own people ---------- */
{
  const both = [HONESTY_RULES, FALLBACK_HONESTY_RULES];
  const has = (re: RegExp) => both.every((r) => re.test(r));
  truthy("beyond care: how sure, and say when unsure", has(/Say how sure you are/) && has(/unsure/));
  truthy("beyond care: three voices kept apart", has(/what historians and archaeologists think/));
  truthy("beyond care: faith is not settled here", has(/Never argue anyone into or out of faith/) && HELPER_SYSTEM.includes("never tell a reader what to believe"));
  truthy("beyond care: hard passages", has(/Hard passages/) && has(/Don't argue for or against them yourself/));
  truthy("beyond care: their own teacher or community", has(/a teacher or their own community/) && has(/not a religious authority/));
  truthy("beyond care: no flattery, no pull to stay, in every prompt", has(/No flattery and no pull to stay/) && both.every((r) => r.includes(PLAIN_COMPANY_RULE)) && ASK_SYSTEM_LIBRARY.includes(PLAIN_COMPANY_RULE));
  truthy("beyond care: in the helper's prompt, after the care rules", HELPER_SYSTEM.includes(HONESTY_RULES) && HELPER_SYSTEM.indexOf(CARE_RULES) < HELPER_SYSTEM.indexOf(PLAIN_COMPANY_RULE));
  truthy("beyond care: no identifying details asked", has(/Don't ask for the reader's name or where they live/));
  truthy("beyond care: the model is told what the Sources row lists", HONESTY_RULES.includes("passages, reference entries, themes and articles") && HONESTY_RULES.includes("don't write a Sources line yourself"));
  truthy("beyond care: stopping never means closing on someone hurting", PLAIN_COMPANY_RULE.includes("This never means closing a conversation with someone who is hurting."));
  truthy("beyond care: a qualified person, never a disclaimer to someone hurting", has(/health or legal questions/) && has(/a qualified person/) && has(/never as a disclaimer to someone hurting/));
  truthy("beyond care: care still wins", has(/"When a reader is struggling" wins over these rules/));
  check("beyond care: frozen (no dates or per-reader parts)", /\b20\d\d\b|\{|\}/.test(both.join("") + PLAIN_COMPANY_RULE), false);
}

/* ---------- the Sources row: built from tool results, never from the answer's words ---------- */
{
  const answer = "Read [Forgiveness](/themes/forgiveness), John 3:16, /themes/invented, /articles/invented, /ref/invented and https://evil.example/themes/love.";
  const cited = citedChapters(answer, "bible");
  check("sources: the answer alone makes none", sourceCollector().list(cited), []);
  check("sources: an outside address cites nothing", cited.has("/themes/love"), false);
  const r = catalogLookup({ query: "forgiveness" });
  truthy("sources: the lookup offers its theme", r.citable?.some((s) => s.kind === "theme" && s.href === "/themes/forgiveness" && r.text.includes(s.href)));
  truthy("sources: every offered page is in the text the model got", (r.citable ?? []).every((s) => r.text.includes(s.href)));
  const c = sourceCollector();
  c.addIfCited(r.citable);
  check("sources: not named in the answer, not listed", c.list(citedChapters("Forgiveness matters.", "bible")), []);
  check("sources: only the tool's page the answer links", c.list(cited).map((s) => s.href), ["/themes/forgiveness"]);
  check("sources: nor from the Next: line", c.list(citedChapters("Yes.\nNext: what is in /themes/forgiveness | why?")), []);
  // every theme and article the tool can offer, looked up by its own name
  const themeRows = JSON.parse(readFileSync("data/themes.json", "utf8")) as { name: string; side?: string }[];
  const articleRows = JSON.parse(readFileSync("public/articles/index.json", "utf8")) as { title: string }[];
  const offered = [...themeRows.filter((t) => (t.side ?? "scriptures") === "scriptures").map((t) => t.name), ...articleRows.map((a) => a.title)].flatMap((query) => catalogLookup({ query }).citable ?? []);
  truthy("sources: themes and articles are both offered", offered.some((s) => s.kind === "theme") && offered.some((s) => s.kind === "article"));
  check("sources: every offered page passes the window's check", offered.filter((s) => isSource(s)).length, offered.length);
  const bad = ["https://evil.example/themes/love", "//evil.example/x", "/themes/../api", "javascript:alert(1)", "/api/ask"];
  check("sources: nothing outside the site gets through", bad.filter((href) => isSource({ kind: "theme", label: "x", href } as Source)), []);
}

/* ---------- Safari 15.6: no lookbehind or newer methods in what the browser loads ---------- */
for (const f of ["src/lib/helper/protocol.ts", "src/lib/helper/paths.ts", "src/lib/helper/sources.ts", "src/lib/helper/answer-links.ts", "src/components/ai-window.tsx"]) {
  const src = readFileSync(f, "utf8");
  check(`Safari: no lookbehind in ${f}`, /\(\?<[=!]/.test(src), false);
  check(`Safari: no newer methods in ${f}`, /\.(at|findLast|findLastIndex|toSorted|toReversed)\(|Object\.hasOwn\(|structuredClone\(/.test(src), false);
}

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
