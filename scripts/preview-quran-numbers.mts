// Screenshots of the Quran's beta word numbers (workbench/quran-word-numbers) without a dev server or a build (`next
// build` needs ~11-16 GB on this shared PC). Not the whole reader page: a harness with the reader's own pieces, the way
// the other preview scripts work (scripts/preview-word-journeys.mts): each verse drawn as reader.tsx draws it (a
// `p.reader-text` with the version's lang and dir, the text through red-letter.tsx VerseWords under strongs-numbers.tsx
// StrongsCtx), the word card (word-study.tsx WordStudy, opened as a number tap opens it), our Tailwind compiled from the
// sources, the live site's fonts. Bundled with esbuild, served on 127.0.0.1 (random port), shot with headless Edge
// (scripts/lib/edge-cdp.ts). The tags, per-place meanings and lexicon come from data/ (the files build-strongs packs).
//   npx tsx scripts/preview-quran-numbers.mts [outDir]        (default docs/quran-numbers-shots)
//   npx tsx scripts/preview-quran-numbers.mts --serve         (just serve, for a look by hand)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import os from "node:os";
import { compile } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import { build } from "esbuild";
// @ts-expect-error -- ws ships no types here; only its constructor, send, on and once are used
import WebSocket from "ws";
import { launchEdge } from "./lib/edge-cdp";
import { lexiconShard } from "../src/lib/strongs";

const root = process.cwd();
const args = process.argv.slice(2);
const serveOnly = args.includes("--serve");
const outDir = args.filter((a) => !a.startsWith("--"))[0] ?? "docs/quran-numbers-shots";
const tmp = path.join(os.tmpdir(), "va-preview-quran-numbers");
mkdirSync(tmp, { recursive: true });

// 1. the harness, in the browser
const entry = path.join(tmp, "entry.tsx");
const src = (p: string) => JSON.stringify(path.join(root, p).replace(/\\/g, "/"));
writeFileSync(
  entry,
  `import { createElement as h, useRef, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { VerseWords } from ${src("src/components/red-letter")};
import { StrongsCtx, setStrongsNums } from ${src("src/components/strongs-numbers")};
import { WordStudy, openWordNums } from ${src("src/components/word-study")};
setStrongsNums(true);
const surah = Number(new URLSearchParams(location.search).get("s") || "112");
function App() {
  const scroller = useRef(null);
  const [data, setData] = useState(null);
  useEffect(() => {
    Promise.all([fetch("/strongs/tanzil/quran.json").then((r) => r.json()), fetch("/__text/" + surah).then((r) => r.json())]).then(([tags, text]) => setData({ tags, text }));
  }, []);
  if (!data) return h("p", null, "loading");
  const ctx = { work: "quran", book: "quran", tags: new Map([["tanzil", data.tags]]) };
  return h(StrongsCtx.Provider, { value: ctx },
    h("main", { ref: scroller, className: "mx-auto max-w-3xl px-4 py-6" },
      h("h1", { className: "mb-3 font-sans text-lg font-semibold" }, "Surah " + surah + " (Tanzil), numbers on"),
      data.text.verses.map((v) => h("p", { key: v.v, "data-v": v.v, "data-ver": "tanzil", lang: "ar", dir: "rtl", className: "reader-text mb-3" },
        h("span", { className: "ml-1 select-none font-sans text-[0.65em] font-semibold text-faint" }, v.v),
        h("span", { "data-text": true, className: "whitespace-pre-line" }, h(VerseWords, { t: v.t, version: "tanzil", chapter: surah, v: v.v })))),
      h(WordStudy, { scroller, rowsKey: 0, versions: ["tanzil"], raised: false })));
}
createRoot(document.getElementById("root")).render(h(App));
window.__open = (v, tag) =>
  fetch("/strongs/tanzil/quran.json").then((r) => r.json()).then((tags) => {
    const g = tags[surah + ":" + v][tag];
    openWordNums({ work: "quran", book: "quran", chapter: surah, v: String(v), version: "tanzil", word: g[0], offset: 0, tag }, g.slice(1));
  });
window.__H = true;
`,
);
await build({
  entryPoints: [entry],
  bundle: true,
  outfile: path.join(tmp, "bundle.js"),
  format: "esm",
  platform: "browser",
  target: "safari15",
  jsx: "automatic",
  tsconfig: path.join(root, "tsconfig.json"),
  nodePaths: [path.join(root, "node_modules")],
  define: { "process.env.NODE_ENV": '"production"', "process.env.NEXT_PUBLIC_SITE": '"scriptures"', "process.env": "{}" },
  logLevel: "error",
  loader: { ".json": "json" },
});

// 2. our CSS, compiled from the sources as the build would; the live site's font classes and stylesheets
const compiler = await compile(readFileSync("src/app/globals.css", "utf8"), { base: path.join(root, "src/app"), onDependency: () => {} });
const css = compiler.build(new Scanner({ sources: [{ base: path.join(root, "src"), pattern: "**/*", negated: false }] }).scan());
const { THEME_INIT_SCRIPT } = await import("../src/lib/theme-script");
const livePage = await (await fetch("https://versesacross.com/read")).text();
const htmlTag = /<html[^>]*>/.exec(livePage)?.[0] ?? "<html>";
const fontClasses = (/class="([^"]*)"/.exec(htmlTag)?.[1] ?? "").split(/\s+/).filter((c) => c && c !== "dark" && c !== "light").join(" ");
const links = ((/<head>([\s\S]*?)<\/head>/.exec(livePage)?.[1] ?? "").match(/<link[^>]+rel="stylesheet"[^>]*>/g) ?? []).join("\n");
const page = (dark: boolean) => `<!doctype html><html lang="en" class="${fontClasses} antialiased"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${links}<script>${THEME_INIT_SCRIPT}</script><script>document.documentElement.classList.toggle("dark",${dark});</script><style>${css}</style></head>
<body class="bg-paper text-ink"><div id="root"></div><script type="module" src="/__bundle.js"></script></body></html>`;

// 3. the lexicon shards for the Arabic ids, as build-strongs.ts packs them
const lex = JSON.parse(readFileSync("data/lexicon/arabic-va.json", "utf8")) as Record<string, unknown>;
const shards: Record<string, Record<string, unknown>> = {};
for (const [k, e] of Object.entries(lex)) (shards[lexiconShard(k)!] ??= {})[k] = e;

const server = createServer(async (req, res) => {
  const u = new URL(req.url ?? "/", "http://x");
  const json = (body: string) => (res.writeHead(200, { "content-type": "application/json" }), res.end(body));
  if (u.pathname === "/") return void (res.writeHead(200, { "content-type": "text/html; charset=utf-8" }), res.end(page(u.searchParams.get("__dark") === "1")));
  if (u.pathname === "/__bundle.js") return void (res.writeHead(200, { "content-type": "text/javascript" }), res.end(readFileSync(path.join(tmp, "bundle.js"))));
  if (u.pathname.startsWith("/__text/")) return void json(readFileSync(`data/texts/quran/tanzil/quran/${Number(u.pathname.slice(8))}.json`, "utf8"));
  const tz = /^\/strongs\/tanzil\/(quran(?:\.here)?\.json)$/.exec(u.pathname);
  if (tz) return void json(readFileSync(path.join("data/strongs/tanzil", tz[1]), "utf8"));
  const sh = /^\/lexicon\/(VA-ARA\d+)\.json$/.exec(u.pathname);
  if (sh) return void json(JSON.stringify(shards[sh[1]] ?? {}));
  try {
    const r = await fetch(`https://versesacross.com${u.pathname}${u.search}`);
    res.writeHead(r.status, { "content-type": r.headers.get("content-type") ?? "application/octet-stream" });
    res.end(Buffer.from(await r.arrayBuffer()));
  } catch {
    res.writeHead(502);
    res.end();
  }
});
await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
console.log("serving", base);
if (serveOnly) await new Promise(() => {});

// 4. headless Edge
const EDGE = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe"].find((p) => existsSync(p))!;
const { edge, pageWs } = await launchEdge(EDGE, path.join(tmp, "edge"));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const ws = new WebSocket(pageWs, { perMessageDeflate: false });
await new Promise((ok) => ws.once("open", ok));
let id = 0;
const waiting = new Map<number, (v: unknown) => void>();
const logs: string[] = [];
ws.on("message", (m: unknown) => {
  const msg = JSON.parse(String(m)) as { id?: number; result?: unknown; method?: string; params?: { exceptionDetails?: { exception?: { description?: string } }; type?: string; args?: { value?: unknown }[] } };
  if (msg.method === "Runtime.exceptionThrown") logs.push(`exception: ${msg.params?.exceptionDetails?.exception?.description}`.slice(0, 300));
  if (msg.method === "Runtime.consoleAPICalled" && msg.params?.type === "error") logs.push(`console.error: ${(msg.params.args ?? []).map((a) => a.value).join(" ")}`.slice(0, 300));
  if (msg.id && waiting.has(msg.id)) {
    waiting.get(msg.id)!(msg.result);
    waiting.delete(msg.id);
  }
});
const cdp = <T = Record<string, unknown>,>(method: string, params: Record<string, unknown> = {}) =>
  new Promise<T>((ok) => {
    const n = ++id;
    waiting.set(n, ok as (v: unknown) => void);
    ws.send(JSON.stringify({ id: n, method, params }));
  });
const evalJs = async <T,>(expr: string) => (await cdp<{ result: { value: T } }>("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.value as T;
await cdp("Page.enable");
await cdp("Runtime.enable");
mkdirSync(outDir, { recursive: true });
const report: Record<string, unknown> = {};
for (const s of [112, 114, 78])
  for (const [w, hgt, phone] of [
    [390, 844, true],
    [1280, 900, false],
  ] as const)
    for (const dark of [false, true]) {
      if (s === 78 && dark) continue;
      await cdp("Emulation.setDeviceMetricsOverride", { width: w, height: hgt, deviceScaleFactor: 2, mobile: phone });
      await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }] });
      await cdp("Page.navigate", { url: `${base}/?s=${s}&__dark=${dark ? 1 : 0}` });
      await sleep(4500);
      const name = `quran-${s}-${w}-${dark ? "dark" : "light"}`;
      // the text with the marks in it must be the verse, unchanged: marks are empty spans (their digits drawn by CSS)
      report[name] = await evalJs<string>(
        `(async () => { const t = await (await fetch("/__text/${s}")).json(); const ps = [...document.querySelectorAll("p[data-v]")]; const same = ps.filter((p, i) => p.querySelector("[data-text]").textContent === t.verses[i].t).length; return ps.length + " verses, " + same + " text unchanged, " + document.querySelectorAll(".sn").length + " marks, dir " + (ps[0] && getComputedStyle(ps[0]).direction) + ", font " + (ps[0] && getComputedStyle(ps[0]).fontFamily.slice(0, 50)); })()`,
      );
      const r = await cdp<{ data: string }>("Page.captureScreenshot", { format: "png" });
      writeFileSync(path.join(outDir, `${name}.png`), Buffer.from(r.data, "base64"));
      if (s !== 78) {
        // the word card: 112:1 هُوَ (tag 1, a pronoun with its per-place meaning); 114:1 بِرَبِّ (tag 1, two words in one)
        await evalJs("window.__open(1, 1)");
        await sleep(2500);
        report[`${name}-card`] = await evalJs<string>(`(() => { const c = [...document.querySelectorAll("div")].reverse().find((d) => /VA-ARA|va\\d|AI-built/.test(d.innerText || "") && d.innerText.length < 2000); return c ? c.innerText.slice(0, 700) : "no card"; })()`);
        const c = await cdp<{ data: string }>("Page.captureScreenshot", { format: "png" });
        writeFileSync(path.join(outDir, `${name}-card.png`), Buffer.from(c.data, "base64"));
      }
    }
report.logs = logs;
writeFileSync(path.join(outDir, "report.json"), JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
ws.close();
edge.kill();
server.close();
process.exit(0);
