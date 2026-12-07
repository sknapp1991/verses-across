/**
 * Checks for docking the helper ("Ask AI") at the right on desktop (hub c86e65d7). Structural: reads the sources.
 * Run: npx tsx scripts/test-ai-dock.mts
 *
 *  - the title bar's button: "Dock to the side" / "Float window", icons from icons.tsx, shown only where it can dock
 *  - the choice is remembered on this device (gs:ai:v1: docked, dockW) and read back on load
 *  - phones and narrow screens: no button, always floating (AI_DOCK_QUERY, the stand-alone pages never dock)
 *  - one chat state: the conversation lives in ai-chat.ts's one store; the window is rendered once in the app shell,
 *    in the row beside the reading, so docking only changes its frame (never a second window, never a remount)
 *  - room: docked, it is an in-flow flex item (not fixed) in the reading's row, after the side panels' Dock
 *  - the docked width is kept within bounds
 *  - nothing newer than Safari 15.6 can run (no :has(), container units, structuredClone, Array.at, etc. in the change)
 */
import { readFileSync } from "node:fs";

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
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

const win = src("src/components/ai-window.tsx");
const shell = src("src/components/app-shell.tsx");
const store = src("src/lib/ai-chat.ts");
const icons = src("src/components/icons.tsx");

/* ---------- the button ---------- */
truthy("button: aria-label Dock to the side", win.includes('"Dock to the side"'));
truthy("button: aria-label Float window", win.includes('"Float window"'));
truthy("button: toggles the store", /onClick=\{\(\) => setAiDocked\(!docked\)\}/.test(win));
truthy("button: icons from icons.tsx", /import \{[^}]*DockRightIcon[^}]*FloatIcon[^}]*\} from "\.\/icons"/.test(win));
truthy("icons.tsx: DockRightIcon", icons.includes("export const DockRightIcon"));
truthy("icons.tsx: FloatIcon", icons.includes("export const FloatIcon"));
truthy("button: only where it can dock", /\{canDock && \(\s*<button/.test(win));

/* ---------- desktop only ---------- */
truthy("canDock = dockable, wide and the dock query", /const canDock = dockable && wide && dockWide;/.test(win));
truthy("docked only where it can dock", /const docked = canDock && chat\.docked;/.test(win));
truthy("dock query: a desktop width", /AI_DOCK_QUERY = "\(min-width: 1024px\) and \(min-height: 501px\)"/.test(store));
truthy("dock query read with a false server value (phones never start docked)", win.includes("useMediaQuery(AI_DOCK_QUERY, false)"));
truthy("dockable defaults to false", win.includes("dockable = false"));
check("stand-alone pages: never dockable", ["src/components/echoes.tsx", "src/components/layers-view.tsx"].map((p) => /<AiWindow dockable/.test(src(p))), [false, false]);

/* ---------- remembered ---------- */
truthy("persisted with the window box", /JSON\.stringify\(\{ open, minimized, box, docked, dockW, deep \}\)/.test(store));
truthy("read back on load", /docked: s\.docked === true,/.test(store));
truthy("width read back only if a number", /dockW: typeof s\.dockW === "number"/.test(store));
truthy("setAiDocked saves (set persists by default)", /export const setAiDocked = \(docked: boolean\) => set\(\{ docked \}\);/.test(store));

/* ---------- one chat state ---------- */
check("ai-chat.ts: one store (one `let chat`)", (store.match(/^let chat: Chat/gm) ?? []).length, 1);
check("the window reads that store once", (win.match(/useAiChat\(\)/g) ?? []).length, 1);
check("the window keeps no messages of its own", /useState<ChatMsg/.test(win), false);
check("the app shell renders the window once", (shell.match(/<AiWindow\b/g) ?? []).length, 1);
truthy("the app shell's window is dockable", shell.includes("<AiWindow dockable />"));
// rendered in the reading's row, after the side panels' Dock: one place for both frames, so no remount
const row = shell.slice(shell.indexOf('<main className="relative min-w-0 flex-1">'), shell.indexOf("<ProgressWatcher />"));
truthy("in the row beside the reading, after the Dock", /\{wide && <Dock \/>\}[\s\S]*<AiWindow dockable \/>\s*<\/div>/.test(row));
check("one <section> frame for both (no second tree when docked)", (win.match(/<section\b/g) ?? []).length, 1);
truthy("the app shell watches only a yes / no (no re-render per streamed word)", shell.includes("useAiDockShowing()") && !/\buseAiChat\(/.test(shell));

/* ---------- room for the reading ---------- */
truthy("docked: in flow, shrink-0 (takes room like the Dock), not fixed", /docked\s*\?\s*"relative shrink-0 border-l border-line"/.test(win));
truthy("floating: fixed", /: `fixed z-40 border/.test(win));
truthy("docked: its width", /const frame = docked\s*\?\s*\{ width: dockW \}/.test(win));
truthy("docked: no dragging the title bar", /onPointerDown=\{docked \? undefined :/.test(win));
truthy("docked: the list folds when it and a side panel are both open", /aiDocked && sidePanel && !veryRoomy/.test(shell));

/* ---------- width bounds ---------- */
const m = /export const clampDockW = \(w: number \| null, vw: number\) =>\s*([\s\S]*?\);)/.exec(store);
truthy("clampDockW found", m);
if (m) {
  const AI_DOCK_W = 400;
  const AI_DOCK_MIN_W = 300;
  const clampDockW = new Function("AI_DOCK_W", "AI_DOCK_MIN_W", "w", "vw", `return ${m[1].replace(/;$/, "")};`) as (a: number, b: number, w: number | null, vw: number) => number;
  check("default width", clampDockW(AI_DOCK_W, AI_DOCK_MIN_W, null, 1600), 400);
  check("never under the minimum", clampDockW(AI_DOCK_W, AI_DOCK_MIN_W, 100, 1600), 300);
  check("at most 45% of the screen", clampDockW(AI_DOCK_W, AI_DOCK_MIN_W, 900, 1200), 540);
  check("at most 640 px", clampDockW(AI_DOCK_W, AI_DOCK_MIN_W, 900, 2400), 640);
}

/* ---------- old Safari ---------- */
const changed = [win, shell, store].join("\n");
for (const [name, re] of [
  ["structuredClone", /structuredClone\(/],
  ["Array.prototype.at", /\.at\(-?\d/],
  ["Object.hasOwn", /Object\.hasOwn\(/],
  [":has()", /:has\(/],
  ["dvw/svw units in the dock", /\d(dvw|svw|lvw)\b/],
] as const)
  check(`no ${name}`, re.test(changed), false);

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
