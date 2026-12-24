/**
 * The in-app helper ("Ask", src/components/ai-window.tsx; Skylar, Dec 2: "a true interactive helper"): Anthropic's
 * Claude answers about the texts and the app, and can open things on the reader's screen. If Claude isn't set up or
 * fails, Google Gemini answers instead, then OpenAI's gpt-oss on Workers AI: silently, the reader never picks one
 * (src/lib/helper/fallback.ts). Gemini and gpt-oss get no tools: they answer from the passage on screen, as before,
 * plus our reference entries for the names in the question (fallbackSystem).
 *
 * - GET → { ready }: whether any service is set up (the app hides the Ask button if none).
 * - POST { question, history, page, verse, context, depth } → the answer as NDJSON events (src/lib/helper/protocol.ts):
 *   text as it streams, "action" events the browser performs, and a plain-words error if every service fails.
 * - POST { messages } (no question) → a short plain-text answer from Gemini, then Workers AI (never Claude; the name
 *   cards, src/components/entity-link.tsx).
 *
 * Keys are Worker secrets that never reach the browser: ANTHROPIC_API_KEY, GEMINI_API_KEY (Workers AI needs none).
 * Limits: the ASK_LIMIT rate limiter (per visitor IP, wrangler.jsonc) plus a small per-instance fallback; questions
 * are capped at 2,000 characters (an attached verse at 6,000), the history is trimmed (src/lib/helper/tools.ts), answers get max_tokens 4,000
 * (8,000 in depth; thinking counts toward it), and the agent loop takes at most 6 model calls, retries included. Claude
 * answers at most HELPER_DAILY_CAP questions a day (default 300; claudeAllowedToday); after that the fallbacks answer.
 * Name cards never use Claude. Token usage is logged to the console only.
 * Sources, shown as "Pages on this site" (src/lib/helper/sources.ts): each service collects the site's own pages its answer drew on (any: the verse
 * the reader attached; Claude: the passages and reference entries its tools returned, and the search hits, themes
 * and articles the answer cites; the fallbacks: the reference notes in their prompt, and the chapter on screen if the answer cites it), and
 * the one that answered sends them once before "done". Never when the helpline card shows, nor for an answer that
 * is only a question to the reader or a "no answer" line.
 * Nothing is stored here: the conversation lives in the reader's browser tab.
 */
import { getCloudflareContext } from "@opennextjs/cloudflare";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { ANSWER_LENGTH, ANSWER_LENGTH_DEEP, ASK_SYSTEM as ASK_SCRIPTURES, ASK_SYSTEM_LIBRARY, DEEP_REQUEST_LINE } from "@/lib/ai";
import { SITE_ORIGIN, SITE_SIDE } from "@/lib/site";
import { encodeEvent, type HelperEvent } from "@/lib/helper/protocol";
import { HELPER_SYSTEM, pageContextText } from "@/lib/helper/prompt";
import { bookFactsBlock } from "@/lib/helper/book-facts";
import { fallbackAuthenticityLines } from "@/lib/authenticity";
import { CARE_RULES, careLevel } from "@/lib/helper/care";
import { FALLBACK_HONESTY_RULES, referenceNotesBlock } from "@/lib/helper/honesty";
import { checkInput, HELPER_TOOLS, MAX_QUESTION, MAX_VERSE_BLOCK, trimHistory, type Turn } from "@/lib/helper/tools";
import { runHelperLoop, type ToolRun } from "@/lib/helper/loop";
import { providerOrder, runProviders, type Provider } from "@/lib/helper/fallback";
import { citedChapters, sourceCollector, type SourceCollector } from "@/lib/helper/sources";
import {
  askChoice,
  askedBefore,
  catalogLookup,
  MAX_QUESTIONS,
  getPassage,
  highlightTarget,
  openPage,
  openPanel,
  openPassage,
  proposePlan,
  proposeSettings,
  referenceLookup,
  attachedVerseSource,
  referenceNotesWithSources,
  screenPassageSource,
  searchTexts,
  type ReadAsset,
} from "@/lib/helper/server-tools";

/** Each Worker serves its own site's books: a literature scholar on Library Across, the scripture helper here. */
const library = SITE_SIDE === "library";
const ASK_SYSTEM = library ? ASK_SYSTEM_LIBRARY : ASK_SCRIPTURES;

const versionRow = z.object({ abbr: z.string().max(40), name: z.string().max(120), language: z.string().max(40) });
const body = z.object({
  /** The helper: the new question, the earlier turns (text only) and what is on screen. */
  question: z.string().trim().max(MAX_QUESTION).optional(),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(8000) })).max(40).optional(),
  page: z
    .object({
      path: z.string().max(300).optional(),
      work: z.string().max(80).optional(),
      workName: z.string().max(120).optional(),
      book: z.string().max(80).optional(),
      chapter: z.number().int().min(1).max(2000).optional().catch(undefined), // a bad one (0) is dropped, not a failed request
      reference: z.string().max(200).optional(),
      versions: z.array(z.object({ id: z.string().max(40), abbr: z.string().max(40), language: z.string().max(40) })).max(20).optional(),
      mode: z.enum(["simple", "advanced"]).optional(),
      // the reader's chosen scriptures and look (a plan stays inside them; a bad one is dropped, not a failed request)
      scope: z
        .object({
          label: z.string().max(80),
          trads: z.array(z.string().regex(/^[a-z0-9-]{1,40}$/)).max(40),
          off: z.array(z.string().max(60)).max(20),
          canon: z.string().max(20),
        })
        .optional()
        .catch(undefined),
      prefs: z.object({ size: z.number().min(8).max(40), look: z.string().max(20), theme: z.string().max(10) }).optional().catch(undefined),
    })
    .nullable()
    .optional(),
  /** The chapter on screen (for the fallback services, which have no tools). */
  context: z
    .object({ reference: z.string().max(200), work: z.string().max(100), versions: z.array(versionRow).max(20), passage: z.string().max(30000) })
    .nullable()
    .optional(),
  /** "Ask about this verse": the verse in every version on screen. */
  verse: z
    .object({ reference: z.string().max(200), texts: z.array(versionRow.extend({ text: z.string().max(4000) })).max(20) })
    .nullable()
    .optional(),
  /** Plain-text requests (name cards): the old shape. */
  messages: z.array(z.object({ role: z.enum(["user", "model"]), text: z.string().max(8000) })).min(1).max(30).optional(),
  /** "deep": a longer, more thorough answer (more thinking, more room); slower. */
  depth: z.enum(["standard", "deep"]).optional(),
});
type Body = z.infer<typeof body>;

type WorkersAI = { run(model: string, input: unknown): Promise<unknown> };
type Limiter = { limit(o: { key: string }): Promise<{ success: boolean }> };
type Assets = { fetch: (r: Request) => Promise<Response> };
type D1 = { prepare(q: string): { bind(...v: unknown[]): { first<T>(): Promise<T | null> } } };
type Env = {
  ANTHROPIC_API_KEY?: string;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  HELPER_DAILY_CAP?: string;
  ASK_LIMIT?: Limiter;
  AI?: WorkersAI;
  ASSETS?: Assets;
  STATS_DB?: D1;
};
const OPENAI_MODEL = "@cf/openai/gpt-oss-120b";

const env = (): Env => {
  try {
    return getCloudflareContext().env as unknown as Env;
  } catch {
    return {};
  }
};
const anthropicKey = () => env().ANTHROPIC_API_KEY ?? process.env.ANTHROPIC_API_KEY;
const geminiKey = () => env().GEMINI_API_KEY ?? process.env.GEMINI_API_KEY;

const cutText = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

const WINDOW_MS = 60_000;
const LIMIT = 8;
const hits = new Map<string, number[]>();
/** The per-instance rate limit (only when there is no ASK_LIMIT binding): stale visitors are dropped as it grows. */
function localLimit(ip: string) {
  const now = Date.now();
  if (hits.size > 500) for (const [k, t] of hits) if (!t.some((x) => now - x < WINDOW_MS)) hits.delete(k);
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  const ok = recent.length < LIMIT;
  if (ok) hits.set(ip, [...recent, now]);
  return ok;
}

/**
 * Daily spend guard for Claude (review H1): at most HELPER_DAILY_CAP questions a UTC day (default 300) go to Claude;
 * after that the day's questions go to the free fallbacks. Counted in the existing D1 stats database (STATS_DB, the
 * anonymous `daily` table: kind "helper", work "claude", no reader details). Without the database, or if it fails,
 * each Worker instance (isolate) counts on its own in memory and stops at the smaller of the cap and
 * PER_ISOLATE_CAP: instances don't share that count, so on a busy day the real total can be a few times higher.
 */
const DEFAULT_DAILY_CAP = 300;
const PER_ISOLATE_CAP = 100;
let memDay = "";
let memCount = 0;
async function claudeAllowedToday(): Promise<boolean> {
  const e = env();
  const cap = Number(e.HELPER_DAILY_CAP ?? process.env.HELPER_DAILY_CAP) || DEFAULT_DAILY_CAP;
  const day = new Date().toISOString().slice(0, 10);
  if (e.STATS_DB) {
    try {
      const row = await e.STATS_DB.prepare(
        "INSERT INTO daily (day, kind, work, version, lang, n) VALUES (?, 'helper', 'claude', 'questions', '*', 1) ON CONFLICT (day, kind, work, version) DO UPDATE SET n = n + 1 RETURNING n",
      )
        .bind(day)
        .first<{ n: number }>();
      if (row && typeof row.n === "number") return row.n <= cap;
    } catch (err) {
      console.error("helper daily count failed", String(err).slice(0, 200));
    }
  }
  if (memDay !== day) {
    memDay = day;
    memCount = 0;
  }
  memCount++;
  return memCount <= Math.min(cap, PER_ISOLATE_CAP);
}

const configured = () => providerOrder({ claude: !!anthropicKey(), gemini: !!geminiKey(), workersAi: !!env().AI });

export async function GET() {
  return Response.json({ ready: configured().length > 0 }, { headers: { "cache-control": "no-store" } });
}

/* ---------- the fallback services (unchanged behaviour, now behind Claude) ---------- */

/** Lines of an SSE stream → plain text, picking the text out of each event's JSON with `pick`. */
function sseToText(stream: ReadableStream<Uint8Array>, pick: (d: unknown) => string) {
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  let buf = "";
  const emit = (line: string, ctl: TransformStreamDefaultController<Uint8Array>) => {
    if (!line.startsWith("data:")) return;
    const data = line.slice(5).trim();
    if (!data || data === "[DONE]") return;
    try {
      const t = pick(JSON.parse(data));
      if (t) ctl.enqueue(enc.encode(t));
    } catch {
      /* partial line */
    }
  };
  return stream.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, ctl) {
        buf += dec.decode(chunk, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          emit(line, ctl);
        }
      },
      flush(ctl) {
        // A last event without a trailing newline would otherwise be dropped.
        buf += dec.decode();
        emit(buf.trim(), ctl);
        buf = "";
      },
    }),
  );
}

type PlainTurn = { role: "user" | "model"; text: string };

/** OpenAI gpt-oss on Workers AI, streamed as plain text. Null when it isn't available or fails. */
async function openaiText(system: string, turns: PlainTurn[], deep = false): Promise<ReadableStream<Uint8Array> | null> {
  const ai = env().AI;
  if (!ai) return null;
  try {
    const out = await ai.run(OPENAI_MODEL, {
      messages: [{ role: "system", content: system }, ...turns.map((t) => ({ role: t.role === "model" ? "assistant" : "user", content: t.text }))],
      stream: true,
      max_tokens: deep ? 8192 : 4096,
      reasoning: { effort: deep ? "medium" : "low" },
    });
    if (!(out instanceof ReadableStream)) return null;
    // Events are either Workers AI's {"response": "…"} or OpenAI-style {"choices":[{"delta":{"content":"…"}}]}.
    return sseToText(out as ReadableStream<Uint8Array>, (d) => {
      const x = d as { response?: unknown; choices?: { delta?: { content?: unknown } }[] };
      if (typeof x.response === "string") return x.response;
      const c = x.choices?.[0]?.delta?.content;
      return typeof c === "string" ? c : "";
    });
  } catch (e) {
    console.error("workers-ai failed", String(e).slice(0, 300));
    return null;
  }
}

/**
 * Google Gemini, streamed as plain text; null when it is busy, out of quota or slow (the next service answers).
 * Free-tier models are sometimes "busy" (503) or out of quota (429): retry once, then Google's rolling aliases.
 */
async function geminiText(system: string, plain: PlainTurn[], deep = false): Promise<ReadableStream<Uint8Array> | null> {
  const key = geminiKey();
  if (!key) return null;
  const turns = plain.map((t) => ({ role: t.role, parts: [{ text: t.text }] }));
  const primary = env().GEMINI_MODEL ?? process.env.GEMINI_MODEL ?? "gemini-3.8-flash";
  const models = [primary, "gemini-flash-latest", "gemini-flash-lite-latest"];
  // Little "thinking" before answering: answers start in a few seconds instead of timing out.
  const payload = (thinking: boolean) =>
    JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: turns,
      generationConfig: { temperature: 0.4, maxOutputTokens: deep ? 8192 : 4096, ...(thinking ? { thinkingConfig: { thinkingLevel: deep ? "medium" : "low" } } : {}) },
    });
  let thinking = true;
  for (let i = 0; i < models.length; i++) {
    const model = models[i];
    // No answer text within 7 s (25 s in depth): don't leave the reader waiting (ticket 7bccc422). The timer stops
    // once the first piece of the answer arrives, so a long answer is never cut off.
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), deep ? 25_000 : 7_000);
    const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: payload(thinking),
      signal: ctl.signal,
    }).catch(() => null);
    if (upstream?.ok && upstream.body) {
      const reader = upstream.body.getReader();
      // Read until the answer's first words have arrived (an event with a "text" part), keeping what came so far.
      const head: Uint8Array[] = [];
      const dec = new TextDecoder();
      let seen = "";
      let ended = false;
      while (!/"text"\s*:/.test(seen)) {
        const r = await reader.read().catch(() => null);
        if (!r || r.done) {
          ended = true;
          break;
        }
        head.push(r.value);
        seen = (seen + dec.decode(r.value, { stream: true })).slice(-4000);
      }
      clearTimeout(timer);
      if (!ended && head.length) {
        const answer = new ReadableStream<Uint8Array>({
          start(c) {
            for (const h of head) c.enqueue(h);
          },
          async pull(c) {
            const { done, value } = await reader.read();
            if (done) c.close();
            else c.enqueue(value);
          },
          cancel(reason) {
            return reader.cancel(reason);
          },
        });
        // Gemini SSE ("data: {json}" lines) → plain text (its "thought" parts left out).
        return sseToText(answer, (d) => {
          const x = d as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
          return x.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? "").join("") ?? "";
        });
      }
      void reader.cancel().catch(() => {});
      console.error("gemini failed", model, "no answer in time");
      return null; // slow: straight to the next service
    }
    const status = upstream?.status ?? 0;
    const detail = upstream ? (await upstream.text().catch(() => "")).slice(0, 300) : "network/timeout";
    clearTimeout(timer);
    console.error("gemini failed", model, status, detail);
    // This model doesn't accept the thinking setting: same model again without it.
    if (status === 400 && thinking && /thinking/i.test(detail)) {
      thinking = false;
      i--;
      continue;
    }
    if (status === 0) return null; // slow or unreachable: don't wait on another Gemini
    if (![404, 429, 500, 502, 503, 504, 524].includes(status)) return null; // bad request etc.: another model won't help
  }
  return null;
}

/** A plain-text stream → text events. "unavailable" when it sent nothing. */
async function pipeText(stream: ReadableStream<Uint8Array> | null, emit: (e: HelperEvent) => void): Promise<"ok" | "unavailable"> {
  if (!stream) return "unavailable";
  const reader = stream.getReader();
  const dec = new TextDecoder();
  let any = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const t = dec.decode(value, { stream: true });
    if (t) {
      any = true;
      emit({ t: "text", d: t });
    }
  }
  return any ? "ok" : "unavailable";
}

/**
 * The old system prompt for the fallback services, with the passage on screen (they have no tools). `notes`: our own
 * reference entries for the names in the question (server-tools.ts referenceNotes; docs/knowledge-base-plan.md 7.2),
 * so these answers are grounded in the same entries Claude's reference_lookup returns. After the care rules, before
 * the passage.
 */
function fallbackSystem(context: Body["context"], deep: boolean, notes = "", page?: Body["page"]): string {
  const sys = [
    deep
      ? ASK_SYSTEM.replace(
          ANSWER_LENGTH,
          library
            ? `${ANSWER_LENGTH_DEEP} Cover the historical and literary context, the author's life and times where they matter, how the main critics read it, and connections to other parts of the book and other works.`
            : `${ANSWER_LENGTH_DEEP} Cover the historical and literary context, the key original-language words, how the main traditions and scholars read it, and connections to related passages.`,
        )
      : ASK_SYSTEM,
    library
      ? "Format with short paragraphs; use **bold** sparingly and simple '-' lists when helpful (no tables). Refer to places in the book by chapter (e.g. Chapter 12), not page numbers."
      : "Format with short paragraphs; use **bold** sparingly and simple '-' lists when helpful (no tables). Give scripture references in the usual form (e.g. Numbers 21:4–9, Surah 2:255, MN 10).",
    // The app shows these in blue with a short Wikipedia card (src/components/entity-link.tsx, ticket 839c4446).
    "Always wrap the names of notable people, deities and named figures, and places that a reader might want to look up in double square brackets with their English Wikipedia article title: [[Irenaeus]], [[Mount Sinai|Sinai]] (title|text shown, when they differ). Up to fifteen per answer, each the first time it appears; never references, books, concepts or groups, and never in the final 'Next:' line.",
    // The app turns this line into tappable suggestion bubbles (src/components/ai-window.tsx).
    "End with one final line in exactly this form: 'Next: <follow-up question> | <follow-up question>' — two short questions (under 12 words each) the reader might like to explore next, written as the reader would ask them.",
    // the care rules (care.ts) before the passage, so a long passage never pushes them out of sight (Fable, Dec 22)
    "",
    CARE_RULES,
  ];
  // honesty and the reference notes come after the care rules (which stay first), scripture side only
  if (!library) sys.push("", FALLBACK_HONESTY_RULES);
  const block = library ? "" : referenceNotesBlock(notes);
  if (block) sys.push("", block);
  if (context)
    sys.push(
      "",
      `The reader currently has ${context.reference} (${context.work}) open, in these versions: ${context.versions.map((v) => `${v.abbr} (${v.language}, ${v.name})`).join("; ")}.`,
      // "Authenticity disputed" from the page context's ids (context.work is the display name), lib/authenticity.ts
      ...fallbackAuthenticityLines(page),
      library ? "The chapter on their screen (paragraph number, then each version's text):" : "The passage on their screen (verse number, then each version's text):",
      context.passage,
    );
  return sys.join("\n");
}

/* ---------- Claude ---------- */

/** Reads the site's static files (texts, search index) in the Worker: the ASSETS binding, else this server. */
function assetReader(request: Request): ReadAsset {
  const cache = new Map<string, Promise<unknown | null>>();
  const assets = env().ASSETS;
  const origin = new URL(request.url).origin;
  return (rel) => {
    let p = cache.get(rel);
    if (!p) {
      p = (async () => {
        try {
          const res = assets ? await assets.fetch(new Request(`${SITE_ORIGIN}${rel}`)) : await fetch(`${origin}${rel}`);
          return res.ok ? await res.json() : null;
        } catch {
          return null;
        }
      })();
      cache.set(rel, p);
    }
    return p;
  };
}

function toolRunner(readAsset: ReadAsset, page: Body["page"], asked = 0) {
  let askedHere = false;
  return async (name: string, input: unknown): Promise<ToolRun> => {
    switch (name) {
      case "search_texts": {
        const c = checkInput(name, input);
        return c.ok ? searchTexts(c.value, { readAsset, page }) : { text: c.error, isError: true };
      }
      case "get_passage": {
        const c = checkInput(name, input);
        return c.ok ? getPassage(c.value, { readAsset, page }) : { text: c.error, isError: true };
      }
      case "catalog_lookup": {
        const c = checkInput(name, input);
        return c.ok ? catalogLookup(c.value) : { text: c.error, isError: true };
      }
      case "open_passage": {
        const c = checkInput(name, input);
        return c.ok ? openPassage(c.value, page) : { text: c.error, isError: true };
      }
      case "open_panel": {
        const c = checkInput(name, input);
        return c.ok ? openPanel(c.value) : { text: c.error, isError: true };
      }
      case "open_page": {
        const c = checkInput(name, input);
        return c.ok ? openPage(c.value) : { text: c.error, isError: true };
      }
      case "propose_study_plan": {
        const c = checkInput(name, input);
        return c.ok ? proposePlan(c.value, page) : { text: c.error, isError: true };
      }
      case "propose_settings":
        return proposeSettings(input, page);
      case "ask_choice": {
        const c = checkInput(name, input);
        if (!c.ok) return { text: c.error, isError: true };
        // a hard cap behind the prompt's "3 or 4": no more questions, and one at a time
        if (asked >= MAX_QUESTIONS) return { text: "That is enough questions. Stop asking and propose now with sensible defaults.", isError: true };
        if (askedHere) return { text: "One question at a time: ask only the first and wait.", isError: true };
        askedHere = true;
        return askChoice(c.value);
      }
      case "highlight": {
        const c = checkInput(name, input);
        return c.ok ? highlightTarget(c.value) : { text: c.error, isError: true };
      }
      case "reference_lookup": {
        const c = checkInput(name, input);
        return c.ok ? referenceLookup(c.value, { readAsset, page }) : { text: c.error, isError: true };
      }
      default:
        return { text: `There is no tool called ${name}.`, isError: true };
    }
  };
}

const REFUSED = "I can’t help with that one. Try asking another way, or about something else in the texts or the app.";
/** A refusal beside the helpline card must not read as a brush-off (Fable, Dec 22). */
const REFUSED_CARE = "I’m glad you told me, and I want you to be safe. I can’t say more about that here, but please reach one of the lines below now. You’re welcome to keep talking with me.";

function claudeProvider(o: {
  system: string;
  tools: boolean;
  turns: Turn[];
  deep: boolean;
  readAsset: ReadAsset;
  page: Body["page"];
  signal: AbortSignal;
  /** the reader's words called for the helpline card */
  care?: boolean;
  /** where the pages its tools returned are collected (only results that went back to the model) */
  sources: SourceCollector;
}): Provider {
  return {
    name: "claude",
    run: async (emit) => {
      const client = new Anthropic({ apiKey: anthropicKey(), maxRetries: 1, timeout: 60_000 });
      const r = await runHelperLoop({
        client,
        system: o.system,
        tools: o.tools ? HELPER_TOOLS : [],
        messages: o.turns.map((t) => ({ role: t.role, content: t.text })),
        effort: o.deep ? "medium" : "low",
        maxTokens: o.deep ? 8000 : 4000, // thinking counts toward it too (review M1)
        emit,
        runTool: toolRunner(o.readAsset, o.page, askedBefore(o.turns)),
        signal: o.signal,
        onResults: (runs) => {
          for (const r of runs)
            if (!r.isError) {
              o.sources.add(r.sources);
              o.sources.addIfCited(r.citable); // search hits, themes, articles: only those the answer cites
            }
        },
      });
      // Usage, to the console only (Workers logs): no question text, no reader details.
      console.log("helper usage", JSON.stringify({ outcome: r.outcome, ...r.usage }));
      if (r.outcome === "refused") {
        o.sources.clear(); // the answer was thrown away
        emit({ t: "text", d: o.care ? REFUSED_CARE : REFUSED });
        return "refused";
      }
      if (r.outcome === "failed") return "unavailable";
      // only a question to the reader (ask_choice), or nothing: no Sources row
      if (r.askedReader) o.sources.clear();
      if (!r.emitted) {
        o.sources.clear();
        emit({ t: "text", d: "Sorry, no answer came back. Please try again." });
      }
      return "ok";
    },
  };
}

/* ---------- the request ---------- */

export async function POST(request: Request) {
  const order = configured();
  if (!order.length) return Response.json({ error: "The helper isn’t set up on this site yet." }, { status: 503 });

  const ip = request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  const limiter = env().ASK_LIMIT;
  let allowed = true;
  // The limiter fails closed for Claude (review H1): if it errors, the question still gets the free fallbacks, but
  // never Claude, so a broken limiter can't run up the bill.
  let limiterOk = true;
  if (limiter)
    allowed = (
      await limiter.limit({ key: ip }).catch(() => {
        limiterOk = false;
        return { success: true };
      })
    ).success;
  else allowed = localLimit(ip);
  if (!allowed) return Response.json({ error: "That’s a lot of questions at once. Please wait a minute and try again." }, { status: 429 });

  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const long = parsed.error.issues.some((i) => i.path[0] === "question" && i.code === "too_big");
    return Response.json({ error: long ? `That question is too long. Please keep it under ${MAX_QUESTION.toLocaleString("en")} characters.` : "Bad request" }, { status: 400 });
  }
  const b = parsed.data;
  const deep = b.depth === "deep";
  const plainMode = !b.question && !!b.messages?.length;
  if (!plainMode && !b.question && !b.verse) return Response.json({ error: "Bad request" }, { status: 400 });

  // The conversation as text turns. Helper: earlier turns + the new question with the page line (and a verse).
  let turns: Turn[];
  if (plainMode) turns = trimHistory(b.messages!.map((m) => ({ role: m.role === "model" ? "assistant" : "user", text: m.text })));
  else {
    // the attached verse has its own cap (the question has MAX_QUESTION; the final turn is exempt from the history cut)
    const verse = b.verse
      ? cutText([`About ${b.verse.reference}:`, ...b.verse.texts.map((t) => `- ${t.abbr} (${t.language}, ${t.name}): "${t.text}"`)].join("\n"), MAX_VERSE_BLOCK) + "\n"
      : "";
    // In depth (one length rule, lib/ai.ts) and the checked "who wrote it" lines for the books asked about
    // (helper/book-facts.ts; user test Dec 23), in the reader's message so every service sees them
    const prevQuestion = [...(b.history ?? [])].reverse().find((t) => t.role === "user")?.text ?? "";
    const facts = b.question && !library ? bookFactsBlock(b.question, prevQuestion) : "";
    const q = `${pageContextText(b.page)}${deep ? `\n${DEEP_REQUEST_LINE}` : ""}${facts ? `\n${facts}` : ""}\n${verse}${b.question || "Please explain this verse."}`;
    turns = trimHistory([...(b.history ?? []), { role: "user", text: q }]);
  }
  if (!turns.length) return Response.json({ error: "Bad request" }, { status: 400 });

  const abort = new AbortController();
  request.signal?.addEventListener("abort", () => abort.abort());
  const readAsset = assetReader(request);
  const plainTurns: PlainTurn[] = turns.map((t) => ({ role: t.role === "assistant" ? "model" : "user", text: t.text }));
  // the helpline card (care.ts): the reader's new question or their last few messages (an answer to "are you thinking
  // about ending your life?" is often just "yes"), whichever model answers
  const care = !plainMode && [b.question ?? "", ...(b.history ?? []).filter((t) => t.role === "user").slice(-3).map((t) => t.text)].some((t) => careLevel(t) === 2);
  // plain mode (name cards) is public too: the same care rules, so a stranger's free text is met well (no card: plain text)
  const fbSystem = plainMode ? `${ASK_SYSTEM}\n\n${CARE_RULES}` : fallbackSystem(b.context, deep, "", b.page);
  // The fallbacks' prompt with our entries for the names in the question (two small static reads), built only when a
  // fallback actually answers, once per request. None when the reader may be in distress (any of their recent words
  // called for the card): then the answer is about them, not the study.
  // Its sources: the attached verse, the entries in the notes, and the chapter on screen (its text went in) only if the
  // answer cites it.
  /** The verse the reader attached, which every service is given: always a source. */
  const attached = b.verse ? attachedVerseSource(b.verse.reference, b.page?.work) : null;
  let fbGrounded: Promise<{ system: string; sources: SourceCollector }> | null = null;
  const fallbackPrompt = () =>
    (fbGrounded ??= (async () => {
      const sources = sourceCollector();
      if (plainMode) return { system: fbSystem, sources };
      if (attached) sources.add([attached]);
      const screen = b.context ? screenPassageSource(b.page) : null;
      if (screen) sources.addIfCited([screen]);
      if (library || care) return { system: fbSystem, sources };
      const r = await referenceNotesWithSources(b.question ?? "", readAsset).catch(() => ({ notes: "", sources: [] }));
      if (!r.notes) return { system: fbSystem, sources };
      sources.add(r.sources);
      return { system: fallbackSystem(b.context, deep, r.notes, b.page), sources };
    })());
  /** Each service's sources, by name: the one that answers sends its own. */
  const collected = new Map<string, SourceCollector>();
  const fallbackRun = (name: string, text: (system: string) => Promise<ReadableStream<Uint8Array> | null>): Provider => ({
    name,
    run: async (emit) => {
      const p = await fallbackPrompt();
      collected.set(name, p.sources);
      return pipeText(await text(p.system), emit);
    },
  });
  // Claude only for the helper itself (name cards use the free services, review M3), only when the rate limiter
  // answered, and only under the day's cap (counted only when Claude would be asked).
  const useClaude = order.includes("claude") && !plainMode && limiterOk && (await claudeAllowedToday());
  if (order.includes("claude") && !plainMode && !useClaude) console.log("helper: Claude skipped", JSON.stringify({ limiterOk }));
  const claudeSources = sourceCollector();
  // (the chapter on screen is not Claude's source: it reads what it needs with get_passage)
  if (attached) claudeSources.add([attached]);
  collected.set("claude", claudeSources);
  const providers: Provider[] = order.filter((n) => n !== "claude" || useClaude).map((name) =>
    name === "claude"
      ? claudeProvider({
          // Library Across (shelved) and the name cards: Claude as a scholar, without the helper's tools.
          system: plainMode || library ? fbSystem : HELPER_SYSTEM,
          tools: !plainMode && !library,
          turns,
          deep,
          readAsset,
          page: b.page,
          signal: abort.signal,
          // the gentler refusal only when this question itself calls for the card (Fable, Dec 22)
          care: careLevel(b.question ?? "") === 2,
          sources: claudeSources,
        })
      : name === "gemini"
        ? fallbackRun(name, (system) => geminiText(system, plainTurns, deep))
        : fallbackRun(name, (system) => openaiText(system, plainTurns, deep)),
  );

  const enc = new TextEncoder();
  if (plainMode) {
    // Name cards read the whole text at once: keep only the answer that wasn't thrown away.
    let text = "";
    const served = await runProviders(providers, (e) => {
      if (e.t === "text") text += e.d;
      else if (e.t === "reset") text = "";
    }, (m, d) => console.error(m, d ?? ""));
    if (!served || !text.trim()) return Response.json({ error: "The AI service is unavailable right now." }, { status: 502 });
    return new Response(text, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(ctl) {
      const send = (e: HelperEvent) => {
        try {
          ctl.enqueue(enc.encode(encodeEvent(e)));
        } catch {
          /* the reader went away */
        }
      };
      // the helpline card, from the reader's own words, whichever model answers (care.ts)
      if (care) send({ t: "care" });
      // the answer as sent (a reset starts it again): only to check which chapters it cites, never to make a link
      let answer = "";
      const relay = (e: HelperEvent) => {
        if (e.t === "text") answer += e.d;
        else if (e.t === "reset") answer = "";
        send(e);
      };
      try {
        const served = await runProviders(providers, relay, (m, d) => console.error(m, d ?? ""));
        if (!served) send({ t: "error", d: "The helper is unavailable right now. Please try again in a little while." });
        else {
          // the pages the answer drew on (none beside the helpline card: then the answer is about the reader)
          send({ t: "sources", d: care ? [] : (collected.get(served)?.list(citedChapters(answer, b.page?.work)) ?? []) });
          send({ t: "done" });
        }
      } catch (e) {
        console.error("helper failed", String(e).slice(0, 300));
        send({ t: "error", d: "Something went wrong. Please try again." });
      }
      try {
        ctl.close();
      } catch {
        /* already closed */
      }
    },
    cancel() {
      abort.abort();
    },
  });
  return new Response(stream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
}
