// A static preview of the Study lab landing (no dev server, no full build: `next build` needs ~11-16 GB): renders
// src/components/study-lab-landing.tsx with react-dom/server (the server's first-visit HTML, before hydration),
// compiles our Tailwind CSS from the sources, and borrows the live site's <head> (fonts, theme script, its CSS) with a
// <base> so the paintings load. Then screenshot it, e.g. with headless Edge's device emulation.
//   npx tsx scripts/preview-lab-landing.mts <out.html> [dark|light]
// (Study lab v3, docs/study-lab-design-v3.md.)
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { compile } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";

const out = process.argv[2] ?? "lab-landing-preview.html";
const mode = process.argv[3] === "light" ? "light" : "dark";
const root = process.cwd();
const { StudyLabLanding } = await import("../src/components/study-lab-landing");
const index = JSON.parse(readFileSync("public/articles/index.json", "utf8")) as { slug: string; volume: number; status: string; depths: Record<string, unknown> }[];
const articles = index.filter((a) => a.status === "published").map((a) => ({ slug: a.slug, volume: a.volume, depths: Object.fromEntries(Object.keys(a.depths).map((d) => [d, 1])) }));
// (the top bar's Home/Back use the app router: a stand-in that does nothing, and this page's address)
const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime");
const { PathnameContext } = await import("next/dist/shared/lib/hooks-client-context.shared-runtime");
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const body = renderToStaticMarkup(
  createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: "/study-lab" }, createElement(StudyLabLanding, { articles }))),
);

// our CSS, compiled from the sources as the build would
const cssIn = readFileSync("src/app/globals.css", "utf8");
const compiler = await compile(cssIn, { base: path.join(root, "src/app"), onDependency: () => {} });
const scanner = new Scanner({ sources: [{ base: path.join(root, "src"), pattern: "**/*", negated: false }] });
const css = compiler.build(scanner.scan());

// the live page's head: fonts (next/font classes on <html>) and its theme bits; our CSS after it wins
const live = await (await fetch("https://versesacross.com/study-lab")).text();
const htmlTag = /<html[^>]*>/.exec(live)?.[0] ?? "<html>";
const fontClasses = (/class="([^"]*)"/.exec(htmlTag)?.[1] ?? "").split(/\s+/).filter((c) => c && c !== "dark" && c !== "light").join(" ");
const head = /<head>([\s\S]*?)<\/head>/.exec(live)?.[1] ?? "";
const links = (head.match(/<link[^>]+rel="stylesheet"[^>]*>/g) ?? []).join("\n");
// (the pre-paint scripts: light/dark and the colour palette the live site starts with)
const inline = (live.match(/<script>[\s\S]*?<\/script>/g) ?? []).filter((x) => /palette|theme|dark/.test(x)).join("\n");
const page = `<!doctype html><html lang="en" class="${fontClasses} ${mode}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<base href="https://versesacross.com/">${links}${inline}<style>${css}</style></head><body>${body}<script>document.documentElement.classList.toggle("dark", ${mode === "dark"});document.documentElement.classList.toggle("light", ${mode !== "dark"});</script></body></html>`;
writeFileSync(out, page);
console.log("wrote", out, page.length, "bytes; css", css.length);
process.exit(0); // (a module the landing imports keeps a handle open)
