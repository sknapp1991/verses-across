/**
 * Checks for the "Sources" row under Ask AI answers (src/lib/helper/sources.ts; Dec 23). No real API calls.
 * Run: npx tsx scripts/test-ask-sources.mts   (the reference checks read the built public/ref files)
 *
 *  - the collector: our own addresses only, each page once, the stronger kinds first, at most MAX_SOURCES, clear
 *  - the event: encoded and parsed back (split across chunks too), a bad one skipped whole, and the parser from before
 *    this change (git HEAD's protocol.ts, when it doesn't know the event) skipping it without losing the rest
 *  - the server tools: get_passage gives its chapter only when text came back; reference_lookup its entries;
 *    search_texts its hits, and catalog_lookup its themes and
 *    articles, only as "if cited" (nothing for works, versions or books); the attached verse; the fallbacks' notes, and the
 *    chapter on screen only if the answer cites it
 *  - every catalog work, book, version and reference slug makes an address SOURCE_HREF accepts
 *  - the agent loop: sources count only for results that went back to the model (not a step that ended at ask_choice)
 *  - the prompts: the model is told not to write its own Sources line
 *  - the shared text: the app's list replaces a line the model wrote
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { BetaContentBlock, BetaMessage, BetaRawMessageStreamEvent } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import { encodeEvent, isSource, MAX_SOURCES, parseEvents, SOURCE_HREF, type HelperEvent, type Source } from "../src/lib/helper/protocol";
import { citedChapters, sourceCollector } from "../src/lib/helper/sources";
import { booksOfWork, catalog } from "../src/lib/catalog";
import { HELPER_MODEL, runHelperLoop, type HelperClient, type ToolRun } from "../src/lib/helper/loop";
import { HELPER_TOOLS } from "../src/lib/helper/tools";
import { HELPER_SYSTEM } from "../src/lib/helper/prompt";
import { HONESTY_RULES, referenceNotesBlock } from "../src/lib/helper/honesty";
import { attachedVerseSource, catalogLookup, getPassage, passageSource, referenceLookup, referenceNotesWithSources, screenPassageSource, searchTexts, type ReadAsset } from "../src/lib/helper/server-tools";
import { shardFile } from "../src/lib/search-text";

let failed = 0;
let passed = 0;
function check(name: string, got: unknown, want: unknown) {
  if (JSON.stringify(got) === JSON.stringify(want)) passed++;
  else {
    failed++;
    console.log(`FAIL ${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }
}
const truthy = (name: string, v: unknown) => check(name, !!v, true);

const P = (href: string, label = href): Source => ({ kind: "passage", label, href });
const R = (slug: string): Source => ({ kind: "ref", label: slug, href: `/ref/${slug}` });

/* ---------- addresses ---------- */
for (const good of ["/read/bible/jhn/3", "/read/bible/jhn/3?v=kjv,rvr1909#v16", "/ref/bethel", "/ref/dan-city", "/themes/forgiveness", "/articles/what-is-grace"])
  truthy(`href ok: ${good}`, SOURCE_HREF.test(good));
for (const bad of ["/themes", "/themes/a/b", "/articles/x?y=1", "/read/quran", "/read/bible/jhn", "/ref/Bethel", "https://evil.example/x", "//evil.example/x", "/read/../../etc", "javascript:alert(1)", "/api/ask", "/read/bible/jhn/3?x=1", "/ref/a b", "/ref/x#top", " /ref/x", "/ref/x\n"])
  check(`href refused: ${JSON.stringify(bad)}`, SOURCE_HREF.test(bad), false);
check("source: empty label refused", isSource({ kind: "ref", label: "", href: "/ref/x" }), false);
check("source: unknown kind refused", isSource({ kind: "web", label: "x", href: "/ref/x" }), false);
check("source: long label refused", isSource({ kind: "ref", label: "x".repeat(121), href: "/ref/x" }), false);

/* ---------- the collector ---------- */
{
  const c = sourceCollector();
  check("collector: empty", c.list(), []);
  c.add(undefined);
  c.add([R("moses"), P("/read/bible/jhn/3?v=kjv#v16", "John 3:16")]);
  c.add([P("/read/bible/jhn/3", "John 3"), R("moses"), { kind: "ref", label: "out", href: "https://example.com" } as Source, { kind: "page", label: "t", href: "/themes/love" } as unknown as Source]);
  check("collector: passages, then entries; each page once; outside links and other kinds dropped", c.list().map((s) => s.href), ["/read/bible/jhn/3?v=kjv#v16", "/ref/moses"]);
  check("collector: the first read of a chapter keeps its label", c.list()[0].label, "John 3:16");
  for (let i = 1; i <= 10; i++) c.add([R(`e${i}`)]);
  check("collector: capped", c.list().length, MAX_SOURCES);
  check("collector: in the order used within a kind", c.list().map((s) => s.href).slice(1, 3), ["/ref/moses", "/ref/e1"]);
  c.clear();
  check("collector: cleared (a refusal)", c.list(), []);
  const ci = sourceCollector();
  ci.addIfCited([P("/read/bible/jhn/3#v16", "John 3:16"), P("/read/bible/rom/8#v28", "Romans 8:28"), R("moses")]);
  check("collector: an uncited chapter is left out", ci.list(), []);
  check("collector: only the cited chapter (never an entry from addIfCited)", ci.list(new Set(["/read/bible/rom/8"])).map((s) => s.href), ["/read/bible/rom/8#v28"]);
  ci.add([P("/read/bible/jhn/3", "John 3")]);
  check("collector: a search hit later read in full takes the read's label and address", ci.list(), [{ kind: "passage", label: "John 3", href: "/read/bible/jhn/3" }]);
  ci.add([P("/read/bible/jhn/3#v5", "John 3:5")]);
  check("collector: read twice, the first read stays", ci.list().map((s) => s.href), ["/read/bible/jhn/3"]);
  check("cited: the closing Next: line is not a citation", [...citedChapters("Grace is a gift.\nNext: What does John 3:16 mean? | Who was Paul?", "bible")], []);
  check("cited: a bold Next line too", [...citedChapters("See Romans 8:28.\n**Next:** What about John 3?", "bible")], ["/read/bible/rom/8"]);
  check("cited: the chapters an answer names, [[names]] too", [...citedChapters("As [[Paul]] says in Romans 8:28, and John 3:16-18.", "bible")].sort(), ["/read/bible/jhn/3", "/read/bible/rom/8"]);
  check("cited: none", citedChapters("Grace is a gift.", "bible").size, 0);
  const odd = sourceCollector();
  odd.add([{ kind: "ref", label: "x", href: "/ref/x", extra: "<script>" } as unknown as Source]);
  check("collector: only the three fields go out", odd.list(), [{ kind: "ref", label: "x", href: "/ref/x" }]);
}

/* ---------- the event ---------- */
{
  const list = [P("/read/bible/jhn/3#v16", "John 3:16"), R("bethel")];
  const wire = encodeEvent({ t: "text", d: "Hi" }) + encodeEvent({ t: "sources", d: list }) + encodeEvent({ t: "done" });
  check("event: round trip", parseEvents(wire).events, [{ t: "text", d: "Hi" }, { t: "sources", d: list }, { t: "done" }]);
  const cut = wire.indexOf("bethel");
  const a = parseEvents(wire.slice(0, cut));
  const b = parseEvents(a.rest + wire.slice(cut));
  check("event: split across chunks", [...a.events, ...b.events], [{ t: "text", d: "Hi" }, { t: "sources", d: list }, { t: "done" }]);
  const bad = '{"t":"sources","d":[{"kind":"page","label":"x","href":"https://evil.example"}]}\n{"t":"sources","d":"nope"}\n{"t":"done"}\n';
  check("event: a bad sources event skipped whole", parseEvents(bad).events, [{ t: "done" }]);
  const many = JSON.stringify({ t: "sources", d: Array.from({ length: 40 }, (_, i) => R(`x${i}`)) }) + "\n";
  check("event: an oversized list skipped", parseEvents(many).events, []);
  check("event: empty list kept (the app's list, nothing to show)", parseEvents('{"t":"sources","d":[]}\n').events, [{ t: "sources", d: [] }]);

  // the parser as it was before this change: an old page open in a tab gets the new event
  const dir = mkdtempSync(join(tmpdir(), "va-old-protocol-"));
  try {
    let old = "";
    try {
      old = execFileSync("git", ["show", "HEAD:src/lib/helper/protocol.ts"], { encoding: "utf8" });
    } catch {
      /* no git here */
    }
    if (!old || old.includes('"sources"')) console.log("(skipped: HEAD's protocol.ts already knows the sources event, or no git)");
    else {
      const setup = pathToFileURL(resolve("src/lib/helper/setup.ts")).href;
      writeFileSync(join(dir, "protocol.ts"), old.replace('from "./setup"', `from ${JSON.stringify(setup)}`).replace(/import type \{ BookRef \} from "\.\.\/catalog";/, "type BookRef = { work: string; book: string; chapter: number };"));
      const mod = (await import(pathToFileURL(join(dir, "protocol.ts")).href)) as { parseEvents: typeof parseEvents };
      check("old client: skips the sources event, keeps the rest", mod.parseEvents(wire).events, [{ t: "text", d: "Hi" }, { t: "done" }]);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/* ---------- the server tools ---------- */
const page = { path: "/read/bible/jhn/3", work: "bible", book: "jhn", chapter: 3, reference: "John 3", versions: [{ id: "kjv", abbr: "KJV", language: "en" }], mode: "simple" as const };
const files: Record<string, unknown> = {
  "/texts/bible/kjv/jhn.json": { chapters: { "3": { verses: [{ v: "16", t: "For God so loved the world" }, { v: "17", t: "For God sent not his Son" }] } } },
  "/texts/bible/rvr1909/jhn.json": { chapters: { "3": { verses: [{ v: "16", t: "Porque de tal manera amó Dios al mundo" }] } } },
};
// the reference entries from the built files, the texts from the stubs above
const readAsset: ReadAsset = async (rel) => {
  if (rel in files) return files[rel];
  const f = join("public", rel);
  return rel.startsWith("/ref/") && existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : null;
};
{
  const r = await getPassage({ book: "John", chapter: 3, verses: "16-17" }, { readAsset, page });
  check("passage: its chapter, the first verse, no ?v= when the reader has those versions on screen", r.sources, [{ kind: "passage", label: "John 3:16-17", href: "/read/bible/jhn/3#v16" }]);
  const r2 = await getPassage({ book: "John", chapter: 3, verses: "16", versions: ["RVR1909"] }, { readAsset, page });
  check("passage: the version read", r2.sources?.[0]?.href, "/read/bible/jhn/3?v=rvr1909#v16");
  const r4 = await getPassage({ book: "John", chapter: 3, verses: "16" }, { readAsset, page: { ...page, work: "quran" } });
  check("passage: reading another work, the versions read are named (WEB had no text here)", r4.sources?.[0]?.href, "/read/bible/jhn/3?v=kjv,rvr1909#v16");
  const r3 = await getPassage({ book: "John", chapter: 3, verses: "16", versions: ["RVR1909", "web"] }, { readAsset, page });
  check("passage: only versions that had the text", r3.sources?.[0]?.href, "/read/bible/jhn/3?v=rvr1909#v16");
  check("passage: no text, no source", (await getPassage({ book: "John", chapter: 4 }, { readAsset, page })).sources, undefined);
  check("passage: unknown chapter, no source", (await getPassage({ book: "John", chapter: 40 }, { readAsset, page })).sources, undefined);
  check("passage: odd verses text kept out of the label", passageSource({ work: "bible", book: "jhn", chapter: 3 }, undefined, "16 (and see 17)")?.label, "John 3");
  check("passage: not a chapter here", passageSource({ work: "bible", book: "jhn", chapter: 99 }), null);
  for (const s of [r.sources, r2.sources].flat()) truthy(`passage: an address the window accepts (${s?.href})`, isSource(s));
}
for (const q of ["Quran", "love", "forgiveness", "Spanish", "zzqqxx"]) {
  const r = catalogLookup({ query: q });
  check(`catalog: nothing sure (only listed): ${q}`, r.sources, undefined);
  check(`catalog: only themes and articles can be cited: ${q}`, (r.citable ?? []).filter((s) => !/^\/(themes|articles)\//.test(s.href)), []);
}
{
  files["/search/kjv/meta.json"] = { version: "kjv", books: [["jhn", [2, 0, ["16", "17"]]]], shards: [""], words: 2 };
  files[`/search/kjv/${shardFile("")}.json`] = { god: [2, 1], world: [2] };
  const r = await searchTexts({ query: "God" }, { readAsset, page });
  check("search: no sure sources", r.sources, undefined);
  check("search: its hits, only if the answer cites them", r.citable?.map((s) => s.href), ["/read/bible/jhn/3#v16", "/read/bible/jhn/3#v17"]);
  const c = sourceCollector();
  c.addIfCited(r.citable);
  check("search: an answer that doesn't cite John 3 lists nothing", c.list(citedChapters("God is love (1 John 4:8).", "bible")), []);
  check("search: an answer that cites John 3:16 lists it once", c.list(citedChapters("See John 3:16.", "bible")).map((s) => s.label), ["John 3:16"]);
}
{
  check("attached verse: resolved through passageSource", attachedVerseSource("John 3:16", "bible"), { kind: "passage", label: "John 3:16", href: "/read/bible/jhn/3#v16" });
  check("attached verse: a range", attachedVerseSource("Romans 8:28-30", "bible")?.href, "/read/bible/rom/8#v28");
  check("attached verse: not a chapter here", attachedVerseSource("Hezekiah 9:9", "bible"), null);
}
if (existsSync("public/ref/index.json")) {
  const r = await referenceLookup({ query: "Bethel" }, { readAsset, page });
  truthy("reference: its entry's page", r.sources?.some((s) => s.kind === "ref" && s.href === "/ref/bethel"));
  truthy("reference: the page is in the tool text too", r.text.includes("/ref/bethel"));
  check("reference: nothing found, no source", (await referenceLookup({ query: "Zzqqxx" }, { readAsset, page })).sources, undefined);
  const n = await referenceNotesWithSources("Where are Bethel and Jerusalem?", readAsset);
  check("fallback notes: their entries, in order", n.sources.map((s) => s.href), ["/ref/bethel", "/ref/jerusalem"]);
  check("fallback notes: none, none", await referenceNotesWithSources("What is grace?", readAsset), { notes: "", sources: [] });
} else console.log("(skipped the reference checks: run npx tsx scripts/kb/build.mts first)");
{
  check("fallback: the chapter on screen", screenPassageSource(page), { kind: "passage", label: "John 3", href: "/read/bible/jhn/3" });
  check("fallback: the reader's own versions (no ?v=)", screenPassageSource({ ...page, versions: [{ id: "kjv", abbr: "KJV", language: "en" }, { id: "rvr1909", abbr: "RVR", language: "es" }] })?.href, "/read/bible/jhn/3");
  check("fallback: no chapter, no source", screenPassageSource({ path: "/themes/love" }), null);
  const route = readFileSync("src/app/api/ask/route.ts", "utf8");
  truthy("fallback: the chapter on screen only if the answer cites it", route.includes("if (screen) sources.addIfCited([screen]);") && !route.includes("sources.add([screen])"));
  truthy("fallback + Claude: the attached verse always", route.includes("if (attached) sources.add([attached]);") && route.includes("if (attached) claudeSources.add([attached]);"));
  truthy("Claude: the chapter on screen is not its source", !/claudeSources\.add\w*\(\[screen/.test(route));
  truthy("route: the answer's citations filter the list", route.includes("list(citedChapters(answer, b.page?.work))") && route.includes('else if (e.t === "reset") answer = "";'));
  // the fallback's collector as the route builds it, with two answers
  const fb = sourceCollector();
  fb.addIfCited([screenPassageSource(page)!]);
  check("fallback: an unrelated answer, no chapter", fb.list(citedChapters("Grace means a gift.", "bible")), []);
  check("fallback: an answer citing John 3, the chapter", fb.list(citedChapters("In John 3:16…", "bible")).map((s) => s.href), ["/read/bible/jhn/3"]);
  check("fallback: a made-up book, no source", screenPassageSource({ ...page, book: "zzz" }), null);
}

/* ---------- every id makes an address the window accepts (a bad id fails here, loudly) ---------- */
{
  const bad: string[] = [];
  const need = (href: string) => {
    if (!SOURCE_HREF.test(href)) bad.push(href);
  };
  for (const w of catalog.works) for (const b of booksOfWork(w.id)) need(`/read/${w.id}/${b.id}/${b.chapters ?? 1}#v1`);
  for (const v of catalog.versions) need(`/read/${v.work}/x/1?v=${v.id}`);
  if (existsSync("public/ref/index.json")) for (const r of (JSON.parse(readFileSync("public/ref/index.json", "utf8")) as { rows: { s: string }[] }).rows) need(`/ref/${r.s}`);
  check("ids: every work, book, version and entry address passes SOURCE_HREF", bad.slice(0, 10), []);
  const refused = catalog.works.flatMap((w) => booksOfWork(w.id).map((b) => `/read/${w.id}/${b.id}/${b.chapters ?? 1}`)).filter((href) => !isSource({ kind: "passage", label: "x", href }));
  check("ids: every chapter address passes safeInternalPath too", refused.slice(0, 10), []);
  truthy("ids: the sweep saw them all", catalog.works.length > 10 && catalog.versions.length > 10);
}

/* ---------- the agent loop: only results that went back to the model ---------- */
type Script = { events?: BetaRawMessageStreamEvent[]; message?: Partial<BetaMessage> };
function stubClient(script: Script[]): HelperClient {
  let n = 0;
  return {
    beta: {
      messages: {
        stream() {
          const s = script[n++] ?? { message: { stop_reason: "end_turn", content: [] } };
          return {
            async *[Symbol.asyncIterator]() {
              for (const e of s.events ?? []) yield e;
            },
            async finalMessage() {
              return { id: "m", type: "message", role: "assistant", model: HELPER_MODEL, content: [], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 }, ...s.message } as unknown as BetaMessage;
            },
            abort() {},
          };
        },
      },
    },
  };
}
const toolUse = (id: string, name: string, input: unknown) => ({ type: "tool_use", id, name, input }) as unknown as BetaContentBlock;
const say = (t: string) =>
  [
    { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
    { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: t } },
    { type: "content_block_stop", index: 0 },
  ] as unknown as BetaRawMessageStreamEvent[];
async function runWith(script: Script[], runTool: (name: string, input: unknown) => Promise<ToolRun>) {
  const c = sourceCollector();
  const out: HelperEvent[] = [];
  const res = await runHelperLoop({
    client: stubClient(script),
    system: HELPER_SYSTEM,
    tools: HELPER_TOOLS,
    messages: [{ role: "user", content: "Who was Moses?" }],
    effort: "low",
    maxTokens: 1000,
    emit: (e) => out.push(e),
    runTool,
    onResults: (runs) => {
      for (const r of runs) if (!r.isError) c.add(r.sources);
    },
    log: () => {},
  });
  return { res, out, list: c.list() };
}
{
  const { res, list, out } = await runWith(
    [
      { message: { stop_reason: "tool_use", content: [toolUse("a", "reference_lookup", { query: "Moses" }), toolUse("b", "get_passage", { book: "Exodus", chapter: 3 }), toolUse("c", "get_passage", { book: "Nope", chapter: 1 })] } },
      { events: say("Moses led Israel out of Egypt."), message: { stop_reason: "end_turn", content: [{ type: "text", text: "Moses led Israel out of Egypt." } as BetaContentBlock] } },
    ],
    async (name, input) =>
      name === "reference_lookup"
        ? { text: "Moses…", sources: [R("moses")] }
        : (input as { book: string }).book === "Nope"
          ? // a failed call that claims a source anyway: an error never counts
            { text: "No chapter", isError: true, sources: [P("/read/bible/gen/1", "Genesis 1")] }
          : { text: "Exodus 3…", sources: [P("/read/bible/exo/3", "Exodus 3")] },
  );
  check("loop: ok", res.outcome, "ok");
  check("loop: the results sent back count", list.map((s) => s.href), ["/read/bible/exo/3", "/ref/moses"]);
  check("loop: no sources event from the loop itself (the route sends it)", out.some((e) => e.t === "sources"), false);
}
{
  const { list } = await runWith(
    [
      { message: { stop_reason: "tool_use", content: [toolUse("a", "get_passage", { book: "Nope", chapter: 1 })] } },
      { message: { stop_reason: "end_turn", content: [{ type: "text", text: "I couldn't find it." } as BetaContentBlock] } },
    ],
    async () => ({ text: "No chapter", isError: true, sources: [P("/read/bible/gen/1")] }),
  );
  check("loop: an error result never counts", list, []);
}
{
  const { list } = await runWith(
    [{ message: { stop_reason: "tool_use", content: [toolUse("a", "get_passage", { book: "John", chapter: 3 }), toolUse("b", "ask_choice", { question: "Which?", options: ["A", "B"] })] } }],
    async (name) => (name === "ask_choice" ? { text: "buttons", endTurn: true } : { text: "John 3…", sources: [P("/read/bible/jhn/3")] }),
  );
  check("loop: a step that ended at a question to the reader never reached the model: no sources", list, []);
  const asked = await runWith(
    [{ message: { stop_reason: "tool_use", content: [toolUse("b", "ask_choice", { question: "Which?", options: ["A", "B"] })] } }],
    async () => ({ text: "buttons", endTurn: true }),
  );
  check("loop: says the turn ended on a question (the route then clears)", asked.res.askedReader, true);
}
{
  const { list } = await runWith(
    [
      { message: { stop_reason: "tool_use", content: [toolUse("a", "get_passage", { book: "John", chapter: 3 })] } },
      { events: say("partial"), message: { stop_reason: "refusal", content: [] } },
    ],
    async () => ({ text: "John 3…", sources: [P("/read/bible/jhn/3")] }),
  );
  // (the route clears them on a refusal: claudeProvider)
  check("loop: collected before a refusal (the route then clears them)", list.length, 1);
  const route = readFileSync("src/app/api/ask/route.ts", "utf8");
  truthy("route: cleared on a question to the reader and on no answer", /if \(r\.askedReader\) o\.sources\.clear\(\);/.test(route) && /if \(!r\.emitted\) \{\s*o\.sources\.clear\(\);/.test(route));
  truthy("route: search hits only if cited", route.includes("o.sources.addIfCited(r.citable)"));
  truthy("route: cleared on a refusal", /outcome === "refused"\) \{\s*o\.sources\.clear\(\)/.test(route));
  truthy("route: sent once before done, none beside the helpline card", route.includes('send({ t: "sources", d: care ? [] : (collected.get(served)?.list(citedChapters(answer, b.page?.work)) ?? []) });\n          send({ t: "done" });'));
  truthy("route: only the service that answered", route.includes("collected.set(name, p.sources)") && route.includes('collected.set("claude", claudeSources)'));
}

/* ---------- the prompts ---------- */
truthy("prompt: the app lists sources, the model writes none", HONESTY_RULES.includes("don't write a Sources line yourself") && HELPER_SYSTEM.includes(HONESTY_RULES));
truthy("prompt: still no outside links", HONESTY_RULES.includes("Never give an outside link"));
truthy("fallback notes: no Sources line asked for", referenceNotesBlock("x").includes("don't write a Sources line yourself") && !referenceNotesBlock("x").includes("[Name]("));

/* ---------- the shared text ---------- */
{
  // ai-share.ts is a browser module; its pure parts load in Node
  const share = (await import("../src/lib/ai-share")) as typeof import("../src/lib/ai-share");
  const pairs = [{ question: "Who?", answer: "Moses led them.\nSources: [Moses](/ref/moses)", sources: [P("/read/bible/exo/3", "Exodus 3"), R("moses")] }];
  check("share: the app's line, full addresses, no entry while the pages are closed (as on screen)", share.sourcesLine(pairs[0].sources), "Pages on this site: Exodus 3 (versesacross.com/read/bible/exo/3)");
  check("share: only closed entries, no line", share.sourcesLine([R("moses")]), "");
  const text = await share.buildShareText(pairs, { versionsHere: [] });
  check("share: the model's own line replaced by the app's", [text.split("Sources:").length - 1, text.split("Pages on this site:").length - 1], [0, 1]);
  truthy("share: under the answer", text.includes("A: Moses led them.\nPages on this site: Exodus 3"));
  check("share: a bold model line dropped too", (await share.buildShareText([{ answer: "Hi.\n**Sources:** [Moses](/ref/moses)\nBye.", sources: [] }], { versionsHere: [] })).includes("Sources"), false);
  const old = await share.buildShareText([{ answer: "Old answer.\nSources: [Bethel](/ref/bethel)" }], { versionsHere: [] });
  truthy("share: an old answer keeps its own line", old.includes("Sources: Bethel"));
  check("share: none, no line", share.sourcesLine([]), "");
}

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
