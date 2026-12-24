/**
 * The helper's agent loop on Claude (src/app/api/ask/route.ts), a manual streaming loop following the Claude API
 * skill (typescript/claude-api/tool-use.md, "Streaming Manual Loop"). A manual loop rather than the SDK's tool runner
 * because each step has to (1) forward text to the reader as it streams, (2) splice browser actions into the same
 * stream, and (3) echo a server-side fallback turn back by the documented rules; it also keeps the loop testable with
 * a stub client (scripts/test-helper.mts).
 *
 * Each step: stream one model turn → forward its text → on tool_use, check each input (zod), run server tools here
 * and answer client actions with "done" at once (the browser performs them from the "action" event) → next step.
 * At most MAX_STEPS model turns; the last one is asked for an answer without tools (tool_choice none).
 *
 * Model settings (skill, Claude Opus 5.5): thinking is always on (no `thinking` field); effort "low" for chat speed;
 * tool_choice stays auto (forced choice is a 400); server-side refusal fallbacks opted in (`fallbacks: "default"`,
 * beta server-side-fallback-2026-07-01) and stop_reason "refusal" handled; the frozen tools + system prompt cached
 * with a breakpoint on the system block, plus top-level automatic caching for the growing turn.
 * Earlier conversation turns come in as plain text (no thinking blocks are ever replayed across questions), so the
 * history can be trimmed freely.
 */
import Anthropic from "@anthropic-ai/sdk";
import type {
  BetaContentBlock,
  BetaContentBlockParam,
  BetaMessage,
  BetaMessageParam,
  BetaMessageStreamParams,
  BetaRawMessageStreamEvent,
  BetaTool,
  BetaToolResultBlockParam,
  BetaToolUseBlock,
} from "@anthropic-ai/sdk/resources/beta/messages/messages";
import type { HelperEvent, Source } from "./protocol";

/** The SDK whose typed errors the loop checks (scripts/test-helper.mts builds its errors from this same copy). */
export { Anthropic as HelperSDK };

export const HELPER_MODEL = "claude-opus-5-5";
export const FALLBACK_BETA = "server-side-fallback-2026-07-01";
/** Model calls per question, retries included. */
export const MAX_STEPS = 6;
export const OUT_OF_ROOM = "(I ran out of room; ask me to continue.)";
/**
 * Working notes ("I'll check the site's themes…") must not reach the reader (user test, Dec 23). The prompt forbids
 * them; as a backstop, each step's opening text is held back until it is longer than this, and dropped when a tool
 * call follows it in the same step (a real answer that long streams as before; a short one shows when the step ends).
 */
export const HOLD_CHARS = 200;
/** Added to the tool result after held-back text, so real words in it are not lost. */
export const NOT_SHOWN = "(Your text before this call was not shown to the reader. If it said something the reader needs, say it again in your answer; never repeat a note about what you are looking up.)";

/** What the loop needs of the SDK client (Anthropic satisfies it; the tests pass a stub). */
export type HelperStream = AsyncIterable<BetaRawMessageStreamEvent> & { finalMessage(): Promise<BetaMessage>; abort(): void };
export type HelperClient = { beta: { messages: { stream(params: BetaMessageStreamParams): HelperStream } } };

/**
 * `sources` / `citable`: our pages the result gave the model / chapters it only listed (sources.ts); they count only
 * once the result goes back to the model (onResults).
 */
export type ToolRun = { text: string; isError?: boolean; endTurn?: boolean; status?: string; action?: Extract<HelperEvent, { t: "action" }>["action"]; line?: string; sources?: Source[]; citable?: Source[] };

export type LoopOptions = {
  client: HelperClient;
  system: string;
  tools: BetaTool[];
  messages: BetaMessageParam[];
  effort: "low" | "medium";
  maxTokens: number;
  emit: (e: HelperEvent) => void;
  /** Runs one tool call (input already parsed from the model; validate it). */
  runTool: (name: string, input: unknown) => Promise<ToolRun>;
  signal?: AbortSignal;
  log?: (msg: string, data?: unknown) => void;
  /**
   * The tool results of one step, called only when they are sent back to the model (so they went into the answer):
   * not for a step that ends the turn (ask_choice) or one cut off by the reader. The route collects their sources.
   */
  onResults?: (runs: ToolRun[]) => void;
};
export type Usage = { input: number; output: number; cacheWrite: number; cacheRead: number; steps: number };
/** `askedReader`: the turn ended on a question to the reader (ask_choice), so the answer is that question. */
export type LoopResult = { outcome: "ok" | "refused" | "failed"; emitted: boolean; usage: Usage; error?: unknown; askedReader?: true };

/** Model-internal block types that must not be echoed from before a fallback boundary (skill: model-migration.md). */
const DROP_BEFORE_FALLBACK = new Set(["thinking", "redacted_thinking", "tool_use", "server_tool_use"]);

/**
 * The assistant content to send back, and the tool calls to run: after a mid-output fallback only what follows the
 * last `fallback` block is the serving model's; before it, thinking and tool_use blocks are dropped (the fallback
 * block itself stays where it was).
 */
export function afterFallback(content: BetaContentBlock[]): { echo: BetaContentBlock[]; toolUses: BetaToolUseBlock[] } {
  let last = -1;
  content.forEach((b, i) => {
    if (b.type === "fallback") last = i;
  });
  const echo = content.filter((b, i) => i >= last || !DROP_BEFORE_FALLBACK.has(b.type));
  const toolUses = content.slice(last + 1).filter((b): b is BetaToolUseBlock => b.type === "tool_use");
  return { echo, toolUses };
}

export async function runHelperLoop(o: LoopOptions): Promise<LoopResult> {
  const log = o.log ?? ((m, d) => console.log(m, d ?? ""));
  const usage: Usage = { input: 0, output: 0, cacheWrite: 0, cacheRead: 0, steps: 0 };
  const messages = [...o.messages];
  let emitted = false;
  let textSoFar = false;
  const emit = (e: HelperEvent) => {
    if (e.t === "text" || e.t === "action") emitted = true;
    o.emit(e);
  };
  let retries = 0;

  for (let step = 0; step < MAX_STEPS; step++) {
    if (o.signal?.aborted) return { outcome: "ok", emitted, usage };
    const lastStep = step === MAX_STEPS - 1;
    const params: BetaMessageStreamParams = {
      model: HELPER_MODEL,
      max_tokens: o.maxTokens,
      betas: [FALLBACK_BETA],
      fallbacks: "default",
      system: [{ type: "text", text: o.system, cache_control: { type: "ephemeral" } }],
      ...(o.tools.length ? { tools: o.tools } : {}),
      // the last step answers with what it has
      ...(lastStep && o.tools.length ? { tool_choice: { type: "none" as const } } : {}),
      output_config: { effort: o.effort },
      cache_control: { type: "ephemeral" },
      messages,
    };

    let message: BetaMessage;
    let stepText = false;
    // this step's opening text, held until it is clearly an answer (HOLD_CHARS) or the step ends without a tool call
    let held = "";
    let dropped = false; // held text was dropped: the model is told with the next tool result
    let holding = true;
    const send = (d: string) => {
      emit({ t: "text", d });
      stepText = true;
      if (d.trim()) textSoFar = true;
      else if (d === "\n\n") textSoFar = false; // a paragraph break: nothing new after it yet
    };
    const out = (d: string) => {
      if (!holding) return send(d);
      held += d;
      if (held.trim().length > HOLD_CHARS) {
        holding = false;
        send(held);
        held = "";
      }
    };
    try {
      const stream = o.client.beta.messages.stream(params);
      const stop = () => stream.abort();
      o.signal?.addEventListener("abort", stop);
      try {
        for await (const ev of stream) {
          if (ev.type === "content_block_start" && ev.content_block.type === "text" && (textSoFar || held.trim())) {
            out("\n\n"); // a new paragraph after a tool step or an earlier text block
          } else if (ev.type === "content_block_start" && (ev.content_block.type === "tool_use" || ev.content_block.type === "server_tool_use") && holding && held) {
            log("helper: working note held back", { chars: held.length }); // the length only, never the text
            if (held.trim()) dropped = true;
            held = "";
          } else if (ev.type === "content_block_delta" && ev.delta.type === "text_delta" && ev.delta.text) {
            out(ev.delta.text);
          }
        }
        message = await stream.finalMessage();
      } finally {
        o.signal?.removeEventListener("abort", stop);
      }
      retries = 0;
    } catch (err) {
      if (o.signal?.aborted || err instanceof Anthropic.APIUserAbortError) return { outcome: "ok", emitted, usage };
      // API errors (auth, rate limit, overload, bad request…) go to the caller, which falls back to the next service.
      if (err instanceof Anthropic.APIError) {
        log("helper: claude api error", { status: err.status, type: err.constructor.name });
        return { outcome: "failed", emitted, usage, error: err };
      }
      // A dropped connection or a tool input the SDK couldn't parse: re-issue the step (twice at most), unless the
      // reader already saw part of it. A retry uses up one of the MAX_STEPS calls (review H1: ≤6 calls in all).
      log("helper: claude stream failed", String(err).slice(0, 200));
      if (stepText || retries++ >= 2) return { outcome: "failed", emitted, usage, error: err };
      continue;
    }

    usage.steps++;
    usage.input += message.usage.input_tokens ?? 0;
    usage.output += message.usage.output_tokens ?? 0;
    usage.cacheWrite += message.usage.cache_creation_input_tokens ?? 0;
    usage.cacheRead += message.usage.cache_read_input_tokens ?? 0;

    // The whole chain declined (the fallback model too): throw away any partial answer.
    if (message.stop_reason === "refusal") {
      log("helper: refusal", { category: message.stop_details?.category ?? null }); // the category only, never the text
      emit({ t: "reset" });
      return { outcome: "refused", emitted, usage };
    }

    const { echo, toolUses } = afterFallback(message.content);
    // held text: the answer when no tool call follows (sent now), a working note when one does (dropped)
    if (held) {
      if (toolUses.length) {
        log("helper: working note held back", { chars: held.length });
        if (held.trim()) dropped = true;
      } else send(held);
      held = "";
    }
    if (message.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content: echo as BetaContentBlockParam[] });
      continue;
    }
    // Out of room (review M1): say so plainly. A tool input cut off at max_tokens can still look valid: never run it.
    if (message.stop_reason === "max_tokens") {
      emit({ t: "text", d: `${textSoFar ? " " : ""}${OUT_OF_ROOM}` });
      return { outcome: "ok", emitted, usage };
    }
    if (!toolUses.length) return { outcome: "ok", emitted, usage };

    messages.push({ role: "assistant", content: echo as BetaContentBlockParam[] });
    const results: BetaToolResultBlockParam[] = [];
    const runs: ToolRun[] = [];
    let ended = false;
    for (const tu of toolUses) {
      let r: ToolRun;
      try {
        r = await o.runTool(tu.name, tu.input);
      } catch (e) {
        log("helper: tool failed", { tool: tu.name, err: String(e).slice(0, 200) });
        r = { text: `The ${tu.name} tool failed on the site's side. Try another way or tell the reader.`, isError: true };
      }
      if (r.endTurn && !r.isError) ended = true;
      if (r.status) emit({ t: "status", d: r.status });
      if (r.action && r.line) emit({ t: "action", action: r.action, line: r.line });
      // the first result says so when the text before the call was held back (it may have been more than a note)
      const content = dropped && !results.length ? `${r.text}\n\n${NOT_SHOWN}` : r.text;
      results.push({ type: "tool_result", tool_use_id: tu.id, content, ...(r.isError ? { is_error: true } : {}) });
      runs.push(r);
    }
    // A question to the reader (ask_choice): the answer comes as their next message, so this one ends here.
    if (ended) return { outcome: "ok", emitted, usage, askedReader: true };
    messages.push({ role: "user", content: results });
    o.onResults?.(runs);
  }
  return { outcome: "ok", emitted, usage };
}

/** The question → Claude's first user message: the page line, then the question (and an attached verse). */
export function userContent(pageLine: string, question: string): string {
  return `${pageLine}\n${question}`;
}
