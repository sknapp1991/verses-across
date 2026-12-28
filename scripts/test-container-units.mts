/**
 * Container queries and container units on Safari 15.6 (Dec 28 test round, docs/test-round/2026-12-28-technical.md).
 * Run: npx tsx scripts/test-container-units.mts   (exits 1 on any failure)
 *
 * Safari 15.6 has neither container units (cqw, cqh, cqi, cqb, cqmin, cqmax) nor @container. A declaration with a
 * container unit is dropped there whole: the reader's `repeat(n, minmax(var(--colmin), 1fr))` with --colmin in cqw
 * turned the columns into one. So:
 *  1. No container unit in a component (.ts / .tsx: class names and inline styles can't be guarded). Use the
 *     reader's measured width, var(--rw) (globals.css, .reader-scroll), or a CSS rule behind @supports.
 *  2. In our CSS, a container unit only inside an `@supports (... 1cq...)` block.
 *  3. @container (Tailwind's `@container` class and its `@min-[..]:` / `@max-[..]:` / `@[..]:` variants) only in the
 *     places below, each checked by hand to still work without it (the variant just never applies on 15.6).
 * Each check is also run on a planted bad example, so a check that can't fail fails here.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

let pass = 0,
  fail = 0;
const check = (name: string, ok: boolean, detail = "") => {
  if (ok) pass++;
  else {
    fail++;
    console.log(`FAIL ${name}${detail ? `: ${detail}` : ""}`);
  }
};

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SRC = join(ROOT, "src");
function files(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) files(p, out);
    else if (/\.(tsx?|css)$/.test(f)) out.push(p);
  }
  return out;
}

const UNIT = /(?<![\w-])-?\d*\.?\d+cq(?:w|h|i|b|min|max)\b/g;

/** Code without its comments (line comments only when they start a line or follow a space, so "https://" stays). */
function stripComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " ")).replace(/(^|\s)\/\/.*$/gm, "$1");
}

/** 1: container units anywhere in component code. */
function unitsInCode(code: string): string[] {
  return stripComments(code).match(UNIT) ?? [];
}

/** 2: container units in CSS outside an @supports block that tests a container unit. */
function unguardedInCss(css: string): string[] {
  const src = stripComments(css);
  const bad: string[] = [];
  const stack: boolean[] = []; // per open block: is it (or a parent) a container-unit @supports?
  let prelude = "";
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === "{") {
      const guarded = (stack.length > 0 && stack[stack.length - 1]) || /@supports[^{]*\dcq(?:w|h|i|b|min|max)\b/.test(prelude);
      stack.push(guarded);
      prelude = "";
    } else if (c === "}") {
      stack.pop();
      prelude = "";
    } else if (c === ";") {
      const decl = prelude;
      prelude = "";
      const guarded = stack.length > 0 && stack[stack.length - 1];
      if (!guarded) for (const m of decl.match(UNIT) ?? []) bad.push(`${m} in "${decl.trim().slice(0, 80)}"`);
    } else prelude += c;
  }
  return bad;
}

/** 3: @container uses: the class itself and its variants. */
const CONTAINER = /(?<![\w-])@container(?![\w-])|(?<![\w-])@(?:min-|max-)?\[[^\]]+\]:|(?<![\w-])@(?:min-|max-)?(?:3xs|2xs|xs|sm|md|lg|xl|[2-7]xl):/g;
function containerUses(code: string): number {
  return (stripComments(code).match(CONTAINER) ?? []).length;
}
// Checked by hand without @container (Safari 15.6), Dec 28:
const CONTAINER_OK: Record<string, { n: number; why: string }> = {
  "src/components/app-shell.tsx": { n: 3, why: "the docked panel tabs show their icons only (each has a title and its panel's own close button)" },
  "src/components/controls.tsx": { n: 6, why: "the colour and size pickers keep their 3 or 4 columns instead of 6 or 7" },
  "src/components/reader.tsx": { n: 7, why: "the desktop bar keeps its settings folded into one button (and the button's label for screen readers only)" },
};

// --- the checks can fail (planted bad examples) ---
check("planted: a cqw in a class name is caught", unitsInCode(`<div className="w-[100cqw]" />`).length === 1);
check("planted: a cqw in an inline style is caught", unitsInCode("const w = `calc(100cqw / ${n})`;").length === 1);
check("planted: a cqw in a comment is not counted", unitsInCode("// 100cqw counted the scrollbar\nconst a = 1;").length === 0);
check("planted: an unguarded cqw in CSS is caught", unguardedInCss(".a { height: 40cqw; }").length === 1);
check("planted: a cqw inside @supports (width: 1cqw) is fine", unguardedInCss("@supports (width: 1cqw) { .a { height: 40cqw; } }").length === 0);
check("planted: a cqw inside another @supports is caught", unguardedInCss("@supports (display: grid) { .a { height: 40cqw; } }").length === 1);
check("planted: a cqw after the guarded block is caught", unguardedInCss("@supports (width: 1cqw) { .a { height: 40cqw; } } .b { width: 9cqi; }").length === 1);
check("planted: @container and its variants are counted", containerUses(`<div className="@container"><p className="hidden @min-[48rem]:flex @[30rem]:grid @md:block" /></div>`) === 4);
check("planted: an email-like @ is not counted", containerUses(`const a = "hello@container.com";`) === 0);

// --- the real files ---
const seen = new Map<string, number>();
for (const p of files(SRC)) {
  const rel = relative(ROOT, p).replace(/\\/g, "/");
  const code = readFileSync(p, "utf8");
  if (p.endsWith(".css")) {
    const bad = unguardedInCss(code);
    check(`${rel}: container units only behind @supports (width: 1cqw)`, bad.length === 0, bad.slice(0, 5).join("; "));
  } else {
    const units = unitsInCode(code);
    check(`${rel}: no container units in component code (use var(--rw) or a guarded CSS rule)`, units.length === 0, units.join(", "));
    const n = containerUses(code);
    if (n) seen.set(rel, n);
  }
}
for (const [rel, n] of seen) {
  const ok = CONTAINER_OK[rel];
  check(
    `${rel}: @container uses checked for Safari 15.6`,
    !!ok && ok.n === n,
    ok ? `${n} uses now, ${ok.n} checked: look at the new ones without @container, then update CONTAINER_OK` : `${n} uses, none checked: make sure it works without @container, then add it to CONTAINER_OK`,
  );
}
for (const rel of Object.keys(CONTAINER_OK)) check(`${rel}: still uses @container (else drop it from CONTAINER_OK)`, seen.has(rel));

// --- the reader's measured width ---
const reader = readFileSync(join(SRC, "components/reader.tsx"), "utf8");
const css = readFileSync(join(SRC, "app/globals.css"), "utf8");
check("reader: the scroller carries .reader-scroll", /className=\{`reader-scroll /.test(reader));
check("reader: --readw is set before paint and kept by a ResizeObserver", /useIsoLayoutEffect\(\(\) => \{\s*const sc = scroller\.current/.test(reader) && /new ResizeObserver\(/.test(reader) && /setProperty\("--readw"/.test(reader));
check("globals.css: print drops the measured screen width", /@media print\s*\{\s*\.reader-scroll\s*\{\s*--readw:\s*initial !important;/.test(css));
check("globals.css: --rw falls back to 100vw without container units", /\.reader-scroll\s*\{\s*--rw:\s*var\(--readw,\s*100vw\);/.test(css));
check("globals.css: --rw uses 100cqw only behind @supports", /@supports \(width: 1cqw\)\s*\{\s*\.reader-scroll\s*\{\s*--rw:\s*var\(--readw,\s*100cqw\);/.test(css));

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
