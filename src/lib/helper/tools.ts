/**
 * The helper's tools (src/app/api/ask/route.ts): their definitions as sent to Claude, the checks on what Claude
 * sends back, the internal-page whitelist and the conversation trimming. Pure (no Worker or browser APIs), so
 * scripts/test-helper.mts can check every piece.
 *
 * Two kinds of tool:
 *  - server tools (search_texts, get_passage, catalog_lookup, reference_lookup) run in the Worker and return text to Claude;
 *  - client actions (open_passage, open_panel, open_page, propose_study_plan, highlight, ask_choice, propose_settings) are done by the browser:
 *    the Worker checks and resolves them, streams an "action" event, and tells Claude "done" at once, so the
 *    loop never waits on the browser.
 *
 * The list is frozen (same order, same text every request) so the prompt cache holds: tools render first, then the
 * system prompt, whose cache_control marker covers both.
 */
import { z } from "zod";
import type { BetaTool } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import type { HighlightTarget, PanelName } from "./protocol";
export { ALLOWED_PAGES, safeInternalPath } from "./paths";

// reference_lookup (Dec 22, docs/knowledge-base-plan.md 7.1) is appended last, here and in HELPER_TOOLS, so the
// earlier tools keep their frozen order (the prompt cache re-warms once)
export const SERVER_TOOLS = ["search_texts", "get_passage", "catalog_lookup", "reference_lookup"] as const;
/** reference_lookup's kinds (src/lib/ref.ts RefKind, plus "any"). */
export const REF_LOOKUP_KINDS = ["person", "place", "deity", "spirit", "creature", "legendary", "group", "any"] as const;
export const CLIENT_TOOLS = ["open_passage", "open_panel", "open_page", "propose_study_plan", "highlight", "ask_choice", "propose_settings"] as const;
export type ServerToolName = (typeof SERVER_TOOLS)[number];
export type ClientToolName = (typeof CLIENT_TOOLS)[number];
export const isServerTool = (n: string): n is ServerToolName => (SERVER_TOOLS as readonly string[]).includes(n);
export const isClientTool = (n: string): n is ClientToolName => (CLIENT_TOOLS as readonly string[]).includes(n);

export const PANELS: readonly PanelName[] = ["settings", "my-study", "plans", "search", "themes", "about", "tour", "groups", "articles", "study-lab"];
/** Settings sections (my-scriptures.ts SettingsSection). */
export const SETTINGS_SECTIONS = ["reading", "display", "versions", "mode", "scriptures", "privacy", "offline", "about", "notifications"] as const;
export const HIGHLIGHT_TARGETS: readonly HighlightTarget[] = ["menu", "home", "search", "listen", "ask", "my-study", "plans", "versions", "display-options", "settings"];

/* ---------- input checks (Claude's tool inputs are untrusted: checked before anything runs) ---------- */

const shortText = (max: number) => z.string().trim().min(1).max(max);
const versionList = z.array(shortText(40)).max(4);

export const INPUTS = {
  search_texts: z.object({ query: shortText(120), work: shortText(60).optional(), versions: versionList.optional() }),
  get_passage: z.object({
    work: shortText(60).optional(),
    book: shortText(60),
    chapter: z.number().int().min(1).max(2000),
    verses: z.string().trim().regex(/^\d{1,3}[a-z]?(\s*[-–]\s*\d{1,3}[a-z]?)?$/).optional(),
    versions: versionList.optional(),
  }),
  catalog_lookup: z.object({ query: shortText(80) }),
  open_passage: z.object({
    work: shortText(60).optional(),
    book: shortText(60),
    chapter: z.number().int().min(1).max(2000),
    verse: z.string().trim().regex(/^\d{1,3}[a-z]?$/).optional(),
    versions: versionList.optional(),
  }),
  open_panel: z.object({
    panel: z.enum(PANELS as [PanelName, ...PanelName[]]),
    section: z.enum(SETTINGS_SECTIONS).optional(),
    query: shortText(120).optional(),
  }),
  open_page: z.object({ path: shortText(200) }),
  ask_choice: z.object({
    question: shortText(200),
    options: z.array(shortText(40)).min(2).max(6),
    allow_other: z.boolean().optional(),
  }),
  // the settings keys are checked field by field in setup.ts (cleanChanges): anything off the whitelist is refused there
  propose_settings: z.record(z.string(), z.unknown()),
  propose_study_plan: z.object({
    anywhere: z.boolean().optional(),
    title: shortText(80),
    days: z
      .array(z.object({ refs: z.array(shortText(60)).min(1).max(6), note: z.string().trim().max(300).optional() }))
      .min(1)
      .max(31),
  }),
  highlight: z.object({ target: z.enum(HIGHLIGHT_TARGETS as [HighlightTarget, ...HighlightTarget[]]) }),
  reference_lookup: z.object({ query: shortText(80), kind: z.enum(REF_LOOKUP_KINDS).optional() }),
} as const;

export type ToolInput<N extends keyof typeof INPUTS> = z.infer<(typeof INPUTS)[N]>;

/** Validate one tool call. `error` is a short message for Claude (it can correct itself and call again). */
export function checkInput<N extends keyof typeof INPUTS>(name: N, input: unknown): { ok: true; value: ToolInput<N> } | { ok: false; error: string } {
  const r = INPUTS[name].safeParse(input);
  if (r.success) return { ok: true, value: r.data as ToolInput<N> };
  const first = r.error.issues[0];
  return { ok: false, error: `Invalid input for ${name}: ${first ? `${first.path.join(".") || "input"} ${first.message}` : "bad input"}` };
}

/* ---------- the tool definitions (frozen; see the note at the top) ---------- */

const versionsProp = {
  type: "array",
  items: { type: "string" },
  description: "Version ids or abbreviations (e.g. kjv, web, rvr1909, or KJV). Leave out to use the reader's own versions.",
} as const;

/** Every tool, in a fixed order. eager_input_streaming: the route streams; inputs are validated with INPUTS before use. */
export const HELPER_TOOLS: BetaTool[] = [
  {
    name: "search_texts",
    description:
      "Full-text search of the site's own scripture texts (the same index as the app's Search). Call this whenever the reader asks where something is said, which verses mention a word or idea, or you need to find a passage you can't name exactly. Words are ANDed; a trailing * matches a prefix (forgiv*). Returns up to 8 matching verses with their text.",
    eager_input_streaming: true,
    input_schema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Words to find, e.g. \"love neighbour\" or \"forgiv*\"." },
        work: { type: "string", description: "Limit to one scripture: a work id or name (bible, tanakh, quran, gita, dhammapada…). Default: what the reader has open." },
        versions: versionsProp,
      },
      required: ["query"],
    },
  },
  {
    name: "get_passage",
    description:
      "The exact text of a chapter or verses from the site's own texts, in the reader's versions unless others are named. Call this before quoting or explaining any passage, so every quote is exact and in the version the reader uses. Never quote scripture from memory.",
    eager_input_streaming: true,
    input_schema: {
      type: "object",
      properties: {
        work: { type: "string", description: "Work id or name (bible, tanakh, quran…). Default: worked out from the book, preferring what the reader has open." },
        book: { type: "string", description: "Book name or id, e.g. John, jhn, Genesis, Surah (Quran), Gita." },
        chapter: { type: "integer", description: "Chapter (or surah) number." },
        verses: { type: "string", description: "A verse or range, e.g. \"16\" or \"1-5\". Leave out for the whole chapter (long chapters are cut short)." },
        versions: versionsProp,
      },
      required: ["book", "chapter"],
    },
  },
  {
    name: "catalog_lookup",
    description:
      "What the site has: traditions, works, books, versions and languages, articles, themes and study paths. Call this when the reader asks whether something is available, which translations exist, or for an article or theme to open.",
    eager_input_streaming: true,
    input_schema: {
      type: "object",
      properties: { query: { type: "string", description: "A tradition, work, book, language, version, article or theme name, e.g. \"Spanish\", \"Quran\", \"forgiveness\"." } },
      required: ["query"],
    },
  },
  {
    name: "open_passage",
    description:
      "Opens a chapter in the reader (optionally at a verse, and with other versions beside it) on the reader's screen. Call this whenever the reader wants to go to or see a passage, instead of telling them how to find it.",
    eager_input_streaming: true,
    input_schema: {
      type: "object",
      properties: {
        work: { type: "string", description: "Work id or name; default worked out from the book." },
        book: { type: "string", description: "Book name or id." },
        chapter: { type: "integer" },
        verse: { type: "string", description: "Verse to scroll to, e.g. \"16\"." },
        versions: { ...versionsProp, description: "Versions to show side by side (ids or abbreviations, at most 4). Leave out to keep the reader's own." },
      },
      required: ["book", "chapter"],
    },
  },
  {
    name: "open_panel",
    description:
      "Opens a part of the app on the reader's screen: settings (optionally at a section), my-study (favorites, notes, highlights, sync), plans (Guided reading: plans, study paths, themes, goals), search (optionally with a query), themes, about, tour (the guided tour), groups (study groups), articles, study-lab. Call this when the reader asks where something is or how to change something, instead of describing the path.",
    eager_input_streaming: true,
    input_schema: {
      type: "object",
      properties: {
        panel: { type: "string", enum: [...PANELS] },
        section: {
          type: "string",
          enum: [...SETTINGS_SECTIONS],
          description: "Settings only: reading (text size, light/dark, Colours), display, versions, mode (Simple/Advanced), scriptures (My scriptures), privacy, offline, about, notifications (the daily verse notification).",
        },
        query: { type: "string", description: "Search only: the words to search for." },
      },
      required: ["panel"],
    },
  },
  {
    name: "open_page",
    description:
      "Opens one of the site's own pages by its path: /articles, /articles/<slug>, /themes, /themes/<id>, /study-paths, /study-lab and the lab tools (/word-journeys, /time-and-place, /echoes, /pop-culture-bible, /speed-reader…), /groups, /about, /whats-new, /coming-soon, /hard-days, /hard-days/children, /help, /study-notes, /prayers, /start (for newcomers: which version, where to begin). Only internal paths; use open_passage for chapters.",
    eager_input_streaming: true,
    input_schema: { type: "object", properties: { path: { type: "string", description: "e.g. /themes/forgiveness" } }, required: ["path"] },
  },
  {
    name: "ask_choice",
    description:
      "Asks the reader one short question with tap-to-answer buttons (2 to 5 answers; the app adds \"Not sure\" and \"Just set it up\"). Use it in the \"build my plan\" and \"set me up\" interviews, at most 3 or 4 questions in all, one per turn. Write no other text with it and stop after calling it: the tapped answer arrives as the reader's next message.",
    eager_input_streaming: true,
    input_schema: {
      type: "object",
      properties: {
        question: { type: "string", description: "The question, plain and short." },
        options: { type: "array", items: { type: "string" }, description: "2 to 5 short answers (a few words each)." },
        allow_other: { type: "boolean", description: "True when they may also type their own answer." },
      },
      required: ["question", "options"],
    },
  },
  {
    name: "propose_study_plan",
    description:
      "Shows the reader a PREVIEW of a reading plan with Save and Change buttons; nothing is saved until they tap Save. Call this when the reader wants a plan or study guide, after agreeing its shape with them (see the interview rules). Each day lists chapter references (\"John 3\", \"Psalm 23\", \"Surah 1\"; whole chapters, so name a single verse in the note) and an optional one-line note: what to notice, a verse to rest on, one small habit, or, when the reader asked for prayers, one short prayer line starting \"A prayer:\". Only books inside the reader's scriptures are accepted, unless they asked for others and you set anywhere true.",
    eager_input_streaming: true,
    input_schema: {
      type: "object",
      properties: {
        title: { type: "string", description: "A short plan name." },
        anywhere: { type: "boolean", description: "True only when the reader explicitly asked for books outside their chosen scriptures." },
        days: {
          type: "array",
          description: "1 to 31 days, in order.",
          items: {
            type: "object",
            properties: {
              refs: { type: "array", items: { type: "string" }, description: "1 to 6 chapter references for this day." },
              note: { type: "string", description: "Optional: one short line for the day (a verse to rest on, a small habit, or a short prayer line starting \"A prayer:\"; plain, no sermon)." },
            },
            required: ["refs"],
          },
        },
      },
      required: ["title", "days"],
    },
  },
  {
    name: "propose_settings",
    description:
      "Suggests app settings as a confirm card; nothing changes until the reader taps Apply. Only these keys exist: preset (protestant, catholic, orthodox, quran, tanakh, everything), addons_on / addons_off (add-on ids: christianity:deuterocanon, christianity:apocrypha, christianity:ethiopian, christianity:writings, judaism:later, islam:later), text_size (small, normal, large, xlarge), look (warm, calm, sepia, night, olive, seashell), light_dark (light, dark, system), mode (simple, advanced), start_plan (a starter plan id: start-bible-14, start-quran-10, start-gita-6, start-dhammapada-7). Include only what the reader chose or agreed to. Anything else is refused.",
    eager_input_streaming: true,
    input_schema: {
      type: "object",
      properties: {
        preset: { type: "string", enum: ["protestant", "catholic", "orthodox", "quran", "tanakh", "everything"] },
        addons_on: { type: "array", items: { type: "string" } },
        addons_off: { type: "array", items: { type: "string" } },
        text_size: { type: "string", enum: ["small", "normal", "large", "xlarge"] },
        look: { type: "string", enum: ["warm", "calm", "sepia", "night", "olive", "seashell"] },
        light_dark: { type: "string", enum: ["light", "dark", "system"] },
        mode: { type: "string", enum: ["simple", "advanced"] },
        start_plan: { type: "string" },
      },
      additionalProperties: false,
    },
  },
  {
    name: "highlight",
    description:
      "Briefly pulses a button on the reader's screen so they can see where it is. Call this when the reader asks where a button is and showing it helps more than opening it.",
    eager_input_streaming: true,
    input_schema: { type: "object", properties: { target: { type: "string", enum: [...HIGHLIGHT_TARGETS] } }, required: ["target"] },
  },
  {
    name: "reference_lookup",
    description:
      "The site's own reference entries for people, gods and other figures, and Bible places: a short summary we wrote, other names, where a place is today and how sure that is, key passages, and the site's pages that link to it (articles, themes, study paths, doorways), with the entry's page (/ref/<slug>). Call it before telling a reader who someone was, what a place is or where it is today, and answer from it. Any spelling or language works (Beth-el, Jerusalén). When there is no entry it says so: then say our references don't cover it.",
    eager_input_streaming: true,
    input_schema: {
      type: "object",
      properties: {
        query: { type: "string", description: "A name: a person, god, creature or place, e.g. \"Krishna\", \"Mount Sinai\", \"Beersheba\"." },
        kind: { type: "string", enum: [...REF_LOOKUP_KINDS], description: "Optional: limit to one kind (person also finds gods and other figures)." },
      },
      required: ["query"],
    },
  },
];

/* ---------- conversation limits ---------- */

/** A question is at most this long (the box stops there too). */
export { MAX_QUESTION } from "./protocol";
/** Earlier turns kept: at most this many messages, each at most MAX_TURN_CHARS, and MAX_HISTORY_CHARS in all. */
export const MAX_TURNS = 12;
export const MAX_TURN_CHARS = 3000;
export const MAX_HISTORY_CHARS = 14000;
/** "Ask about this verse": the verse in every version on screen is capped on its own (review M2). */
export const MAX_VERSE_BLOCK = 6000;

export type Turn = { role: "user" | "assistant"; text: string };

const cutTurn = (s: string) => (s.length > MAX_TURN_CHARS ? s.slice(0, MAX_TURN_CHARS) + " …" : s);

/**
 * The conversation to send: the newest turns that fit, oldest dropped first, each long earlier one cut, and always
 * starting with a reader's question (the API needs a user turn first) and with roles alternating (two in a row are
 * joined). The final turn (the new question, with its page line and any attached verse, each capped on its own) is
 * never cut (review M2).
 */
export function trimHistory(turns: Turn[]): Turn[] {
  const clean = turns.filter((t) => (t.role === "user" || t.role === "assistant") && typeof t.text === "string" && t.text.trim());
  const joined: Turn[] = [];
  clean.forEach((t, i) => {
    const final = i === clean.length - 1;
    const text = final ? t.text : cutTurn(t.text);
    const last = joined[joined.length - 1];
    if (last && last.role === t.role) last.text = final ? `${cutTurn(last.text)}\n\n${text}` : cutTurn(`${last.text}\n\n${text}`);
    else joined.push({ role: t.role, text });
  });
  const out: Turn[] = [];
  let size = 0;
  for (let i = joined.length - 1; i >= 0 && out.length < MAX_TURNS; i--) {
    size += joined[i].text.length;
    if (size > MAX_HISTORY_CHARS && out.length) break;
    out.unshift(joined[i]);
  }
  while (out.length && out[0].role !== "user") out.shift();
  return out;
}
