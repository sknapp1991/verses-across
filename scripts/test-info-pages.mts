/**
 * The info pages' facelift (my brother, hub 9a91230c: "Give the 'how the bible came to be', 'why bibles differ', and
 * 'about verses across' a facelift like we did for articles/studylab/themes"): checks that nothing was dropped and that
 * the new look keeps to the Safari 15.6 rules.
 *
 *   npx tsx scripts/test-info-pages.mts               the checks (exit 1 on a failure)
 *   npx tsx scripts/test-info-pages.mts --baseline    save the pages' text as it is now (docs/info-pages-shots/before/text.json)
 *
 * 1. Nothing dropped: each page is rendered on the server (react-dom/server, as the build does), on Verses Across and,
 *    for /about, on Library Across too (NEXT_PUBLIC_SITE=library, in a child process: the site is fixed at import).
 *    Against the baseline: every text node of before is still in the page's text, and every word is there at least as
 *    many times as before (less the few navigation words the new top bar replaced: ALLOWED_GONE).
 * 2. The links: every address linked before is still linked (and every #entry of Why Bibles differ, which the reader's
 *    "Not in every Bible" marks open).
 * 3. Safari 15.6: no Array.at, structuredClone, findLast, :has(), lookbehind or Tailwind /NN colour classes in the
 *    touched files; every mask-image with its -webkit- twin; color-mix only after a plain fallback. The CSS checked is
 *    the "Info pages facelift" block of globals.css.
 * 4. Metadata as it was (title, description, path), and the /bible-history and /differences pages still send Library
 *    Across visitors to Verses Across.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createElement, type ReactElement } from "react";
import { renderToString } from "react-dom/server";
import catalogJson from "../data/catalog.json";
import { AI_TRANSLATIONS } from "../src/lib/ai-translation-methods";

const args = process.argv.slice(2);
const BASE_FILE = "docs/info-pages-shots/before/text.json";
const PAGES = [
  { route: "/bible-history", file: "src/app/bible-history/page.tsx", sides: ["scriptures"] },
  { route: "/differences", file: "src/app/differences/page.tsx", sides: ["scriptures"] },
  { route: "/about", file: "src/app/about/page.tsx", sides: ["scriptures", "library"] },
  // (Dec 29) how our AI translations are made and checked: About's quiet look, Verses Across only (not in the baseline)
  { route: "/about/ai-translations", file: "src/app/about/ai-translations/page.tsx", sides: ["scriptures"] },
] as const;
/** The words the old "← Back to reading" / "← Home" link carried: the top bar's "⌂ Home" and "← Previous page" do its job now. */
const ALLOWED_GONE: Record<string, number> = { back: 1, to: 1, reading: 1 };

type Snap = { html: string; meta: Record<string, unknown> };

/** Render one page on this process's site (a child process for the other site). */
async function renderHere(file: string, route: string): Promise<Snap> {
  const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime");
  const { PathnameContext, PathParamsContext, SearchParamsContext } = await import("next/dist/shared/lib/hooks-client-context.shared-runtime");
  const mod = (await import(pathToFileURL(path.resolve(file)).href)) as { default: () => ReactElement; metadata: Record<string, unknown> };
  const noop = () => {};
  const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
  const html = renderToString(
    createElement(
      AppRouterContext.Provider,
      { value: router as never },
      createElement(PathnameContext.Provider, { value: route }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams() as never }, mod.default()))),
    ),
  );
  const m = mod.metadata as { title?: unknown; description?: unknown; alternates?: unknown; openGraph?: { title?: unknown; url?: unknown } };
  return { html, meta: { title: m.title, description: m.description, alternates: m.alternates, og: m.openGraph?.title ?? null, ogUrl: m.openGraph?.url ?? null } };
}

// a child process: render the asked pages on this side and print them as JSON
if (args[0] === "--emit") {
  const out: Record<string, Snap> = {};
  for (const p of PAGES) if ((p.sides as readonly string[]).indexOf(process.env.NEXT_PUBLIC_SITE === "library" ? "library" : "scriptures") >= 0) out[p.route] = await renderHere(p.file, p.route);
  process.stdout.write("@@JSON@@" + JSON.stringify(out));
  process.exit(0);
}

function renderSide(side: "scriptures" | "library"): Record<string, Snap> {
  const r = spawnSync(process.execPath, ["--import", "tsx", "scripts/test-info-pages.mts", "--emit"], {
    env: { ...process.env, NEXT_PUBLIC_SITE: side === "library" ? "library" : "scriptures" },
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  const at = r.stdout.indexOf("@@JSON@@");
  if (at < 0) throw new Error(`render on ${side} failed:\n${r.stderr.slice(0, 3000)}`);
  return JSON.parse(r.stdout.slice(at + 8)) as Record<string, Snap>;
}

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'", "#x27": "'" };
const decode = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (m, e: string) =>
    e[0] === "#" ? String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : (ENT[e] ?? m),
  );
/** (the fold buttons' chevrons are decoration: the old one sat before a title, the new one after it) */
const norm = (s: string) => s.replace(/[▸▾]/g, "").replace(/\s+/g, " ").trim();
/** The page's text: scripts and styles out, each tag a space (so blocks never run together), entities decoded. */
const textOf = (html: string) => norm(decode(html.replace(/<(script|style)[\s\S]*?<\/\1>/g, " ").replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, " ")));
/** The same with tags removed outright: inline links and bold words run on in their sentence. */
const flowOf = (html: string) => norm(decode(html.replace(/<(script|style)[\s\S]*?<\/\1>/g, " ").replace(/<!--[\s\S]*?-->/g, "").replace(/<\/?(p|li|h[1-6]|div|section|article|header|footer|nav|ul|ol|main|aside|br|summary|details|button|dt|dd)\b[^>]*>/g, " ").replace(/<[^>]+>/g, "")));
/** Each block's text (p, li, h1-h3, footer): what must survive whole. */
function blocksOf(html: string): string[] {
  const out: string[] = [];
  const re = /<(p|li|h1|h2|h3|footer)\b[^>]*>([\s\S]*?)<\/\1>/g;
  for (let m = re.exec(html); m; m = re.exec(html)) {
    const inner = m[2];
    // (a block holding other blocks is checked through them)
    if (/<(p|li|ul|ol|h[1-6])\b/.test(inner)) continue;
    const t = norm(decode(inner.replace(/<[^>]+>/g, "")));
    if (t) out.push(t);
  }
  return out;
}
const words = (t: string) => (t.toLowerCase().match(/[\p{L}\p{N}]+(?:[’'][\p{L}]+)?/gu) ?? []);
const hrefsOf = (html: string) => {
  const s = new Set<string>();
  const re = /href="([^"]*)"/g;
  for (let m = re.exec(html); m; m = re.exec(html)) s.add(decode(m[1]));
  return [...s].sort();
};

type Base = Record<string, { text: string; blocks: string[]; words: Record<string, number>; hrefs: string[]; ids: string[]; meta: Record<string, unknown> }>;
function snapshot(all: Record<string, Snap>, side: string): Base {
  const out: Base = {};
  for (const [route, s] of Object.entries(all)) {
    const counts: Record<string, number> = {};
    for (const w of words(textOf(s.html))) counts[w] = (counts[w] ?? 0) + 1;
    const ids = (s.html.match(/\sid="([^"]+)"/g) ?? []).map((x) => x.slice(5, -1)).sort();
    out[`${side}${route}`] = { text: flowOf(s.html), blocks: blocksOf(s.html), words: counts, hrefs: hrefsOf(s.html), ids, meta: s.meta };
  }
  return out;
}

const now: Base = { ...snapshot(renderSide("scriptures"), "scriptures"), ...snapshot(renderSide("library"), "library") };

if (args.includes("--baseline")) {
  mkdirSync(path.dirname(BASE_FILE), { recursive: true });
  writeFileSync(BASE_FILE, JSON.stringify(now, null, 1));
  console.log(`baseline saved: ${BASE_FILE} (${Object.keys(now).join(", ")})`);
  process.exit(0);
}

let failed = 0;
let passed = 0;
function check(name: string, ok: boolean, detail?: unknown) {
  if (ok) passed++;
  else {
    failed++;
    console.error(`FAIL ${name}${detail === undefined ? "" : `\n  ${JSON.stringify(detail).slice(0, 1500)}`}`);
  }
}

/* ---- 1 and 2: nothing dropped ---- */
if (!existsSync(BASE_FILE)) {
  console.error(`no baseline (${BASE_FILE}): run with --baseline on the old pages first`);
  process.exit(1);
}
const before = JSON.parse(readFileSync(BASE_FILE, "utf8")) as Base;
for (const [key, was] of Object.entries(before)) {
  const is = now[key];
  check(`${key}: rendered`, !!is);
  if (!is) continue;
  // every block of text (a paragraph, a list item, a heading) still there, word for word
  const gone = was.blocks.filter((b) => is.text.indexOf(norm(b)) < 0 && !/^← (Back to reading|Home)$/.test(b));
  check(`${key}: every paragraph, list item and heading kept word for word (${was.blocks.length})`, gone.length === 0, gone);
  // every word at least as often as before
  const short: string[] = [];
  for (const [w, n] of Object.entries(was.words)) {
    const have = is.words[w] ?? 0;
    if (have + (ALLOWED_GONE[w] ?? 0) < n) short.push(`${w}: ${have}/${n}`);
  }
  check(`${key}: every word at least as often as before`, short.length === 0, short);
  // every link still there
  const lost = was.hrefs.filter((h) => is.hrefs.indexOf(h) < 0 && h !== "/" && h !== "/read");
  check(`${key}: every link kept`, lost.length === 0, lost);
  // every id (the anchors: #timeline, #mat-17-21, #notification-privacy, …) still there
  const ids = was.ids.filter((i) => is.ids.indexOf(i) < 0 && !/-body$/.test(i));
  check(`${key}: every anchor id kept`, ids.length === 0, ids);
  // metadata as it was
  check(`${key}: metadata unchanged`, JSON.stringify(was.meta) === JSON.stringify(is.meta), { was: was.meta, is: is.meta });
}

/* ---- the new look is there ---- */
{
  const all = renderSide("scriptures");
  for (const [route, s] of Object.entries(all)) {
    // (About is toned down, my brother on hub 9a91230c: a faint wash at the top only, no trail, plain heads, no painting)
    if (route === "/about") {
      check(`${route}: a quiet wash, no trail`, /ip-wash-quiet/.test(s.html) && !/ip-trail/.test(s.html));
      check(`${route}: plain section heads`, (s.html.match(/ip-sec-plain/g) ?? []).length === 5);
      check(`${route}: no painting`, !/ip-paint/.test(s.html));
      check(`${route}: quiet fact cards`, /ip-facts-quiet/.test(s.html));
    } else if (route === "/about/ai-translations") {
      check(`${route}: a quiet wash, no trail`, /ip-wash-quiet/.test(s.html) && !/ip-trail/.test(s.html));
      check(`${route}: plain section heads (8, with #word-links)`, (s.html.match(/ip-sec-plain/g) ?? []).length === 8);
      // one row per AI translation in the catalog, no more, no less (src/lib/ai-translation-methods.ts)
      const ai = (catalogJson as { versions: { id: string; kind?: string }[] }).versions.filter((v) => v.kind === "ai").map((v) => v.id).sort();
      check(`${route}: the rows are exactly the catalog's AI versions (${ai.length})`, JSON.stringify(AI_TRANSLATIONS.map((r) => r.id).sort()) === JSON.stringify(ai), { rows: AI_TRANSLATIONS.map((r) => r.id), catalog: ai });
      check(`${route}: a table row for each`, ai.every((id) => s.html.includes(`id="t-${id}"`)));
      // every mention of CC0 for our corrections carries the scope sentence (the owner's ask, Dec 29)
      const scope = "This covers only our corrections, not the underlying texts, which keep their own licenses.";
      check(`${route}: CC0 for corrections with its scope`, textOf(s.html).includes(scope));
      check("/about: CC0 for corrections with its scope", textOf(all["/about"].html).includes(scope) && /\/about\/ai-translations/.test(all["/about"].html));
      check("LICENSES.md: CC0 for corrections with its scope", readFileSync("LICENSES.md", "utf8").replace(/\s+/g, " ").includes(scope));
    } else check(`${route}: the wash`, /ip-wash/.test(s.html) && /ip-trail/.test(s.html));
    check(`${route}: Share in the top bar`, /aria-label="Share this page"/.test(s.html));
    check(`${route}: a section rail`, /aria-label="On this page"/.test(s.html) && /lab-rail/.test(s.html));
    check(`${route}: coloured section heads`, (s.html.match(/ip-sec-head/g) ?? []).length >= 3);
    check(`${route}: one h1`, (s.html.match(/<h1\b/g) ?? []).length === 1);
  }
  check("/bible-history: the timeline", /ip-tl/.test(all["/bible-history"].html));
  check("/differences: fact cards", /ip-facts/.test(all["/differences"].html));
}

/* ---- 4. Library Across: the two Verses Across pages send visitors on; /about renders as Library Across ---- */
{
  const src = (f: string) => readFileSync(f, "utf8");
  check("/bible-history redirects on Library Across", /SITE_SIDE !== "scriptures"\) permanentRedirect\(`\$\{ORIGINS\.scriptures\}\/bible-history`\)/.test(src("src/app/bible-history/page.tsx")));
  check("/about/ai-translations redirects on Library Across", /SITE_SIDE !== "scriptures"\) permanentRedirect\(`\$\{ORIGINS\.scriptures\}\/about\/ai-translations`\)/.test(src("src/app/about/ai-translations/page.tsx")));
  check("/differences redirects on Library Across", /SITE_SIDE !== "scriptures"\) permanentRedirect\(`\$\{ORIGINS\.scriptures\}\/differences`\)/.test(src("src/app/differences/page.tsx")));
  check("library /about names Library Across", /About Library Across/.test(now["library/about"]?.text ?? ""));
  check("library /about has no Verses-Across-only parts", !/Study group chat is for ages 13|Testers’ chat|Daily verse notification/.test(now["library/about"]?.text ?? ""));
}

/* ---- 3. Safari 15.6 ---- */
const TOUCHED = ["src/app/bible-history/page.tsx", "src/app/differences/page.tsx", "src/app/about/page.tsx", "src/components/info-page.tsx", "src/app/about/ai-translations/page.tsx", "src/lib/ai-translation-methods.ts"];
const css = readFileSync("src/app/globals.css", "utf8");
// (later features append their own blocks after it: the block is found by its two markers, not by being last)
const START = "/* ===== Info pages facelift";
const END = "/* ===== end Info pages facelift ===== */";
const at = css.indexOf(START);
const to = css.indexOf(END);
const block = at > 0 && to > at ? css.slice(at, to + END.length) : "";
const bare = block.replace(/\/\*[\s\S]*?\*\//g, "");
check("globals.css: the Info pages facelift block, once, whole (rules inside, braces balanced)", block !== "" && css.indexOf(START, at + 1) < 0 && css.indexOf(END, to + 1) < 0 && bare.includes("{") && bare.split("{").length === bare.split("}").length);
for (const f of TOUCHED) {
  const s = readFileSync(f, "utf8").replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
  check(`${f}: no Array.at`, !/\.at\(\s*-?\d/.test(s));
  check(`${f}: no structuredClone / findLast`, !/structuredClone|findLast/.test(s));
  check(`${f}: no :has()`, !/:has\(/.test(s));
  check(`${f}: no lookbehind`, !/\(\?<[=!]/.test(s));
  const slash = s.match(/\b(bg|text|border|ring|from|to|via|decoration|outline|fill|stroke|shadow|divide|placeholder|caret|accent)-[a-z-]+\/\d+/g) ?? [];
  check(`${f}: no Tailwind /NN colour classes`, slash.length === 0, slash);
  check(`${f}: no color-mix`, !/color-mix\(/.test(s));
}
{
  const b = block.replace(/\/\*[\s\S]*?\*\//g, "");
  check("CSS block: no :has()", !/:has\(/.test(b));
  const masks = (b.match(/(^|[;{\s])mask-image\s*:/g) ?? []).length;
  const wk = (b.match(/-webkit-mask-image\s*:/g) ?? []).length;
  check(`CSS block: each mask-image has its -webkit- twin (${masks}/${wk})`, masks === wk);
  // color-mix only as an override after a plain value in the same rule
  const rules = b.split("}");
  const bad = rules.filter((r) => /color-mix\(/.test(r) && !/@supports/.test(r)).map((r) => r.trim().slice(0, 80));
  check("CSS block: color-mix only inside @supports", bad.length === 0, bad);
  check("CSS block: reduced motion respected", /prefers-reduced-motion: reduce/.test(b));
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
