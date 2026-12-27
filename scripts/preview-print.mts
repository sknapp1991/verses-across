/**
 * Sample PDFs and screenshots of the print page, with headless Edge's own print-to-PDF.
 *   npx tsx scripts/preview-print.mts <outDir> [--base http://127.0.0.1:3000] name=selection …
 * With --base: the running site's /print?p=… pages (and the picker and a book page at phone width), with the time and
 * the browser's memory for each. Without it: no build needed; the page is put together here from the same component
 * and bookHtml, with the CSS compiled from the sources (fonts from the live site), to check the layout on paper.
 */
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, writeFileSync, writeSync } from "node:fs";
import { createServer } from "node:http";
import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";

const args = process.argv.slice(2);
const at = args.indexOf("--base");
let base = at >= 0 ? args.splice(at, 2)[1] : "";
const [outDir, ...samples] = args;
mkdirSync(outDir, { recursive: true });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const live = !!base;

let server: ReturnType<typeof createServer> | undefined;
if (!live) {
  const { createElement } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { compile } = await import("@tailwindcss/node");
  const { Scanner } = await import("@tailwindcss/oxide");
  const { PrintView } = await import("../src/components/print-view");
  const lib = await import("../src/lib/print-book");
  const { booksOfWork } = await import("../src/lib/catalog");
  const compiler = await compile(readFileSync("src/app/globals.css", "utf8"), { base: path.resolve("src/app"), onDependency: () => {} });
  const css = compiler.build(new Scanner({ sources: [{ base: path.resolve("src"), pattern: "**/*", negated: false }] }).scan());
  const livePage = await (await fetch("https://versesacross.com/articles")).text();
  const fontClasses = (/<html[^>]*class="([^"]*)"/.exec(livePage)?.[1] ?? "").split(/\s+/).filter((c) => c !== "dark" && c !== "light").join(" ");
  const sheets = [...livePage.matchAll(/<link[^>]+rel="stylesheet"[^>]*>/g)].map((m) => /href="([^"]+)"/.exec(m[0])![1]);
  const liveCss = await Promise.all(
    sheets.map(async (h) => {
      const u = new URL(h, "https://versesacross.com");
      const text = await (await fetch(u)).text();
      return text.replace(/url\((["']?)(?!data:|https?:|\/)([^)"']+)\1\)/g, (_m, q: string, p: string) => `url(${q}${new URL(p, u).pathname}${q})`);
    }),
  );
  const index = JSON.parse(readFileSync("public/offline/index.json", "utf8"));
  const page = (p: string) => {
    const items = lib.parseSelection(p)!;
    const resolved = items.map((i) => lib.booksFor(i, index)!);
    const html = renderToStaticMarkup(
      createElement(PrintView, {
        sel: p,
        items: resolved.map((r) => ({ version: r.version.id, books: r.books.map((b) => b.id), whole: r.whole })),
        bytes: lib.selectionBytes(resolved, index),
        tooBig: false,
        choices: [],
      }),
    );
    const books = resolved
      .flatMap((r, i) =>
        r.books.map((b) => {
          const file = JSON.parse(readFileSync(path.join("public", "texts", r.version.work, r.version.id, `${b.id}.json`), "utf8"));
          return `<div>${lib.bookHtml(r.version, booksOfWork(r.version.work).find((x) => x.id === b.id)!, file, i)}</div>`;
        }),
      )
      .join("");
    // the date is added in the browser on the real page
    const today = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    const all = html
      .replace('<section class="pcredits', () => `${books}<section class="pcredits`)
      .replace(/(versesacross\.com|libraryacross\.com)\.<\/p><\/section>/, `$1. Saved ${today}.</p></section>`);
    if (!all.includes(`Saved ${today}.`)) throw new Error("no place for the date");
    return `<!doctype html><html lang="en" class="${fontClasses} antialiased"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>${liveCss.join("\n")}</style><style>${css}</style></head><body class="overflow-hidden">${all}</body></html>`;
  };
  server = createServer(async (req, res) => {
    const u = new URL(req.url ?? "/", "http://x");
    if (u.pathname === "/print") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      return res.end(page(u.searchParams.get("p")!));
    }
    const r = await fetch(`https://versesacross.com${u.pathname}`);
    res.writeHead(r.status, { "content-type": r.headers.get("content-type") ?? "application/octet-stream" });
    res.end(Buffer.from(await r.arrayBuffer()));
  });
  await new Promise<void>((ok) => server!.listen(0, "127.0.0.1", ok));
  base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
}

// @ts-expect-error -- ws ships no types here
const { default: WebSocket } = await import("ws");
const { launchEdge } = await import("./lib/edge-cdp");
const exe = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe"].find((p) => existsSync(p))!;
const { edge, pageWs } = await launchEdge(exe, path.join(os.tmpdir(), "va-preview-print"));
const ws = new WebSocket(pageWs, { perMessageDeflate: false, maxPayload: 1024 * 1024 * 1024 });
await new Promise((ok) => ws.once("open", ok));
let id = 0;
const waiting = new Map<number, (v: { result?: unknown; error?: unknown }) => void>();
ws.on("message", (m: unknown) => {
  const msg = JSON.parse(String(m));
  waiting.get(msg.id)?.(msg);
  waiting.delete(msg.id);
});
const cdp = <T,>(method: string, params: Record<string, unknown> = {}) =>
  new Promise<T>((ok, no) => {
    const n = ++id;
    waiting.set(n, (msg) => (msg.error ? no(new Error(JSON.stringify(msg.error))) : ok(msg.result as T)));
    ws.send(JSON.stringify({ id: n, method, params }));
  });
const js = async <T,>(expression: string) => (await cdp<{ result: { value: T } }>("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result.value;

/** Memory of this run's Edge only (the processes on its own profile), in MB. */
const memory = () =>
  Number(
    execFileSync("powershell", ["-NoProfile", "-Command", "(Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'msedge.exe' -and $_.CommandLine -like '*va-preview-print*' } | Measure-Object WorkingSetSize -Sum).Sum / 1MB"]).toString().trim() || 0,
  ) | 0;

async function open(url: string, width: number, height: number, ready: string) {
  await cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
  await cdp("Page.navigate", { url: base + url });
  for (let i = 0; i < 1200; i++) {
    await sleep(250);
    if (await js<boolean>(`document.readyState === "complete" && !!(${ready})`)) break;
  }
  await js("document.fonts.ready.then(() => 1)");
  await sleep(800);
}
async function shot(file: string) {
  const r = await cdp<{ data: string }>("Page.captureScreenshot", { format: "png" });
  writeFileSync(path.join(outDir, file), Buffer.from(r.data, "base64"));
  console.log("shot", path.resolve(outDir, file));
}

for (const s of samples) {
  const [name, sel] = [s.slice(0, s.indexOf("=")), s.slice(s.indexOf("=") + 1)];
  const t0 = Date.now();
  await open(`/print?p=${sel}`, 390, 800, live ? `[...document.querySelectorAll("button")].some(b => b.textContent === "Save as PDF" && !b.disabled)` : `document.querySelector(".pbook")`);
  const loaded = Date.now() - t0;
  await shot(`${name}-phone.png`);
  // a look at the text itself on screen
  await js(`document.querySelector(".pbook").scrollIntoView()`);
  await sleep(500);
  await shot(`${name}-text.png`);
  const t1 = Date.now();
  // A4, the page's own margins and page numbers
  const { stream } = await cdp<{ stream: string }>("Page.printToPDF", { paperWidth: 8.27, paperHeight: 11.69, preferCSSPageSize: true, printBackground: false, displayHeaderFooter: false, transferMode: "ReturnAsStream" });
  const printed = Date.now() - t1;
  const mb = memory();
  const file = path.join(outDir, `${name}.pdf`);
  const fd = openSync(file, "w");
  for (;;) {
    const c = await cdp<{ data: string; base64Encoded: boolean; eof: boolean }>("IO.read", { handle: stream, size: 4 << 20 });
    writeSync(fd, Buffer.from(c.data, c.base64Encoded ? "base64" : "utf8"));
    if (c.eof) break;
  }
  closeSync(fd);
  const pdf = readFileSync(file);
  const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page\b/g) ?? []).length;
  console.log(`pdf ${path.resolve(file)}: ${pages} pages, ${(pdf.length / 1e6).toFixed(2)} MB; loaded in ${(loaded / 1000).toFixed(1)} s, printed in ${(printed / 1000).toFixed(1)} s, Edge memory after printing ${mb} MB`);
}
if (live) {
  await open("/print/bundle?p=kjv,charles", 390, 1200, `document.querySelector("ol li")`);
  await shot("bundle-picker-phone.png");
  await open("/read/enoch/1en", 390, 800, `document.querySelector("h1")`);
  await shot("book-page-phone.png");
  await open("/print?p=kjv:jhn", 1280, 800, `document.querySelector(".pbook")`);
  await shot("print-page-desktop.png");
}
ws.close();
edge.kill();
server?.close();
process.exit(0);
