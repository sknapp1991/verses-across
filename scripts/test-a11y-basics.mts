/**
 * Accessibility basics that are easy to break again without noticing (a11y pass, Dec 23; docs/user-tests-dec23/
 * mobile-newcomer.md). Run: npx tsx scripts/test-a11y-basics.mts   (exits 1 on any failure)
 *
 *  1. Old Safari (15.6) colours. Tailwind writes `bg-accent/10` (a colour variable at an opacity) as color-mix(), with
 *     the SOLID colour as the fallback for browsers without it, so on Safari 15.6 a faint accent wash becomes solid
 *     accent and the text on it can't be read. Fails on a strong colour token (accent, ink, muted, faint, trad, heard,
 *     glow, tc…) as a background or gradient under 50% (bg-, from-, via-, to-), and on any arbitrary var() colour at an
 *     opacity. Surfaces and tints (paper, panel, raised, line, *-soft) at an opacity are fine: solid, they still read.
 *     Use bg-accent-soft, or bg-accent-mid (globals.css @utility, with a fallback). Static colours (bg-black/40,
 *     bg-[#5f8fc4]/10) are fine: Lightning CSS turns them into plain colours at build time.
 *  2. color-mix() in our own CSS (globals.css): each declaration needs a plain fallback just before it (the same
 *     property), unless it is inside an @supports block or a ::highlight() rule (which 15.6 doesn't have anyway); and
 *     no inline style sets a background with color-mix() (no fallback is possible there: use a class).
 *  3. Contrast: grey (--muted) and faint (--faint) text read at WCAG AA (4.5:1) on paper, panel, raised and the accent
 *     and glow tints, in every look and mode, under every Accent choice (scripts/check-contrast.mts checks every
 *     other pair).
 *  4. Screen readers and touch: the verse number's short name and its one hint, focus into and back out of the verse
 *     box, and the touch areas of the back link and the landing pages' breadcrumbs.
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
    else if (/\.(tsx|ts)$/.test(f)) out.push(p);
  }
  return out;
}
const read = (p: string) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");

/* ---------- 1. colour tokens at an opacity ---------- */

const STRONG = "accent|accent-text|accent-ink|ink|muted|faint|trad|heard|glow|tc|tc-on";
// the opacity: /10, or an arbitrary one, /[0.08] or /[8%]
const ALPHA = "(\\d+|\\[[0-9.]+%?\\])";
const OPACITY = new RegExp(`(?:^|[\\s"'\`:])((?:bg|from|via|to)-(${STRONG})/${ALPHA})(?![\\w-])`, "g");
// any colour variable at an opacity: bg-[var(--tc)]/20, bg-[color:var(--x)]/20, and v4's bg-(--x)/20, bg-(color:--x)/20
const ARBITRARY = new RegExp(`(?:^|[\\s"'\`:])((?:bg|from|via|to)-(?:\\[(?:color:)?var\\(--[a-z0-9-]+[^\\]]*\\]|\\((?:color:)?--[a-z0-9-]+\\))/${ALPHA})`, "g");
/** An opacity as a percentage: "10" -> 10, "[0.08]" -> 8, "[8%]" -> 8. */
const pct = (a: string) => (a.startsWith("[") ? (a.endsWith("%]") ? Number(a.slice(1, -2)) : Number(a.slice(1, -1)) * 100) : Number(a));
/** The class names in `text` that old Safari would show as a solid strong colour. */
function badOpacity(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(OPACITY)) if (pct(m[3]) < 50) out.push(m[1]);
  for (const m of text.matchAll(ARBITRARY)) out.push(m[1]);
  return out;
}
// known and left on purpose: file -> classes, with why
const ALLOWED: Record<string, { classes: string[]; why: string }> = {
  "src/components/ai-window.tsx": {
    classes: ["bg-accent/30"],
    why: "the helper window's 6px resize edges light up on hover; solid accent there on old Safari is harmless (another builder's file: move to hover:bg-accent-mid when it is free)",
  },
};
check("planted: bg-accent/10 is caught", badOpacity('className="rounded-full bg-accent/10 text-accent"').join() === "bg-accent/10");
check("planted: hover:bg-ink/30 is caught", badOpacity("x hover:bg-ink/30").join() === "bg-ink/30");
check("planted: bg-[var(--tc)]/20 is caught", badOpacity("a bg-[var(--tc)]/20").length === 1);
check("planted: bg-accent/[0.08] and to-ink/[8%] are caught", badOpacity("a bg-accent/[0.08] b to-ink/[8%]").join() === "bg-accent/[0.08],to-ink/[8%]");
check("planted: bg-(--x)/20 and bg-(color:--tc)/20 are caught", badOpacity("a bg-(--x)/20 b bg-(color:--tc)/20").length === 2);
check("planted: bg-accent/[0.8] passes", badOpacity("bg-accent/[0.8]").length === 0);
check("planted: bg-accent-soft/60 and bg-accent/80 pass", badOpacity("bg-accent-soft/60 bg-accent/80 bg-panel/90 bg-black/40").length === 0);
for (const p of files(SRC)) {
  const rel = relative(ROOT, p).replace(/\\/g, "/");
  const bad = badOpacity(read(p)).filter((c) => !ALLOWED[rel]?.classes.includes(c));
  check(`${rel}: no strong colour at a low opacity (Safari 15.6 shows it solid)`, !bad.length, [...new Set(bad)].join(", ") + " -> use bg-accent-soft or bg-accent-mid");
}

/* ---------- 2. color-mix() fallbacks in our own CSS, and none in inline backgrounds ---------- */

type Decl = { prop: string; value: string };
/** Each color-mix() declaration without a plain fallback before it (outside @supports and ::highlight). */
function mixWithoutFallback(css: string): string[] {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const stack: { prelude: string; decls: Decl[] }[] = [{ prelude: "", decls: [] }];
  const out: string[] = [];
  let buf = "";
  let quote = "";
  const decl = () => {
    const t = buf.trim();
    buf = "";
    const i = t.indexOf(":");
    if (i <= 0 || t.startsWith("@")) return;
    const d = { prop: t.slice(0, i).trim(), value: t.slice(i + 1).trim() };
    const block = stack[stack.length - 1];
    const exempt = stack.some((b) => /@supports|::highlight/.test(b.prelude));
    if (!exempt && /color-mix\(/.test(d.value)) {
      const prev = block.decls[block.decls.length - 1];
      if (!prev || prev.prop !== d.prop || /color-mix\(/.test(prev.value)) out.push(`${block.prelude} { ${d.prop}: ${d.value} }`);
    }
    block.decls.push(d);
  };
  for (const ch of text) {
    if (quote) {
      buf += ch;
      if (ch === quote) quote = "";
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      buf += ch;
    } else if (ch === "{") {
      stack.push({ prelude: buf.trim(), decls: [] });
      buf = "";
    } else if (ch === ";") decl();
    else if (ch === "}") {
      decl();
      if (stack.length > 1) stack.pop();
    } else buf += ch;
  }
  return out;
}
check("planted: a bare color-mix() is caught", mixWithoutFallback(".a { background: color-mix(in srgb, var(--x) 5%, transparent); }").length === 1);
check(
  "planted: one with a fallback, or in @supports or ::highlight, passes",
  mixWithoutFallback(
    ".a { background: var(--s); background: color-mix(in srgb, var(--x) 5%, transparent); } @supports (color: color-mix(in lab, red, red)) { .b { color: color-mix(in srgb, red 5%, blue); } } ::highlight(x) { background-color: color-mix(in srgb, red 5%, blue); }",
  ).length === 0,
);
const css = read(join(SRC, "app", "globals.css"));
const bare = mixWithoutFallback(css);
check("globals.css: every color-mix() has a plain fallback for Safari 15.6", !bare.length, bare.join(" | "));
const INLINE_MIX = /background(?:Color)?\s*:\s*["'`][^"'`]*color-mix\(/;
check("planted: an inline color-mix() background is caught", INLINE_MIX.test('style={{ background: "color-mix(in srgb, red 5%, blue)" }}'));
for (const p of files(SRC)) {
  const rel = relative(ROOT, p).replace(/\\/g, "/");
  check(`${rel}: no inline color-mix() background (no fallback possible: use a class)`, !INLINE_MIX.test(read(p)));
}

/* ---------- 3. grey and faint text contrast ---------- */

function block(selector: string): Record<string, string> | null {
  const at = css.indexOf(`\n${selector}`);
  if (at < 0) return null;
  const open = css.indexOf("{", at);
  const body = css.slice(open + 1, css.indexOf("}", open));
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\b/g)) out[m[1]] = m[2].toLowerCase();
  return out;
}
const lum = (h: string) =>
  [0, 2, 4]
    .map((i) => parseInt(h.slice(1 + i, 3 + i), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
check("planted: the contrast maths (#777 on white is 4.48:1)", Math.abs(ratio("#777777", "#ffffff") - 4.48) < 0.01);
const root = block(":root {")!;
const dark = { ...root, ...block(".dark {")! };
const looks: Record<string, { t: Record<string, string>; dark: boolean }> = { "classic light": { t: root, dark: false }, "classic dark": { t: dark, dark: true } };
for (const id of ["warm", "calm", "sepia", "olive", "seashell"]) {
  looks[`${id} light`] = { t: { ...root, ...block(`html[data-palette="${id}"] {`)! }, dark: false };
  looks[`${id} dark`] = { t: { ...dark, ...block(`html[data-palette="${id}"] {`)!, ...block(`html[data-palette="${id}"].dark {`)! }, dark: true };
}
looks["night dark"] = { t: { ...dark, ...block('html[data-palette="night"] {')! }, dark: true };
const ACCENTS = ["teal", "indigo", "wine", "forest", "amber", "slate"];
const lowest: string[] = [];
/** The worst ratio of `fg` over the surfaces and tints. */
const worstOf = (fg: string, bgs: string[]) => Math.min(...bgs.map((bg) => ratio(fg, bg)));
check("planted: the old Warm dark faint on its tint fails (3.86:1)", worstOf("#8f8981", ["#15130f", "#0b3533"]) < 4.5);
check("planted: the old Classic light faint fails", worstOf("#8d877d", ["#fbfaf7", "#f3f1ec", "#ffffff"]) < 4.5);
for (const [name, { t, dark: isDark }] of Object.entries(looks)) {
  const tints = [t["accent-soft"], t["glow-soft"]];
  for (const a of ACCENTS) {
    const own = isDark ? block(`html[data-accent="${a}"][data-palette="${name.split(" ")[0]}"].dark {`) : null;
    tints.push(own?.["accent-soft"] ?? block(`html[data-accent="${a}"][data-palette]${isDark ? ".dark" : ""} {`)!["accent-soft"]);
  }
  for (const fg of ["muted", "faint"]) {
    const worst = worstOf(t[fg], [t.paper, t.panel, t.raised, ...tints]);
    check(`${name}: --${fg} ${t[fg]} reads at AA on every surface and tint`, worst >= 4.5, `${worst.toFixed(2)}:1`);
    if (fg === "faint") lowest.push(`${name} ${worst.toFixed(2)}`);
  }
  check(`${name}: faint and grey text stay two different colours`, t.faint !== t.muted, t.faint);
}

/* ---------- 4. screen readers and touch ---------- */

const parts = read(join(SRC, "components", "verse-parts.tsx"));
const quick = read(join(SRC, "components", "verse-quick.tsx"));
const label = /aria-label=\{`Verse \$\{label\}([^`]*)`\}/.exec(parts)?.[1] ?? "missing";
check("verse number: a short name ending in 'options', no instructions in it", label.endsWith(", options") && !/Tap|press/i.test(label), label);
check(
  "verse number: its how-to is one hint, on the first verse number only (not in every number's markup)",
  /setAttribute\("aria-describedby", VERSE_BOX_HELP_ID\)/.test(parts) && !/aria-describedby=\{/.test(parts) && /id=\{VERSE_BOX_HELP_ID\}/.test(quick),
);
check("verse number: a tap's own click doesn't open the box a second time", /now - upAt\.current > 500/.test(parts));
check("verse number: its touch area stops short of the first letter", /after:-right-1/.test(parts) && !/after:-inset-x-2/.test(parts));
check("verse number: a screen reader's bare click opens the box", /e\.detail === 0/.test(parts));
check("verse box: focus moves in when it opens and back when it closes", /\.focus\(\{ preventScroll: true \}\)/.test(quick) && /back\.focus\(/.test(quick));
check("verse box: Escape closes it", /e\.key === "Escape" && onClose\(\)/.test(quick));
const chrome = read(join(SRC, "components", "page-chrome.tsx"));
check("back link: a taller touch area (py-1.5, cancelled by -my-1.5)", /-my-1\.5 py-1\.5/.test(chrome));
const landing = read(join(SRC, "components", "landing-page.tsx"));
check("landing breadcrumbs: a touch area round the small text", /const CRUMB = "[^"]*after:-inset-y-1\.5/.test(landing) && (landing.match(/className=\{CRUMB\}/g) ?? []).length >= 3);

console.log(`faint, worst pair per look: ${lowest.join(" | ")}`);
console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
