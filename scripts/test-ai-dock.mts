/**
 * Checks for docking the helper ("Ask AI") at the right on desktop (hub c86e65d7). Structural: reads the sources.
 * Run: npx tsx scripts/test-ai-dock.mts
 *
 *  - the title bar's button: "Dock to the side" / "Float window", icons from icons.tsx, shown only where it can dock
 *  - the choice is remembered on this device (gs:ai:v1: docked, dockW) and read back on load
 *  - phones and narrow screens: no button, always floating (AI_DOCK_QUERY)
 *  - the Study lab pages (hub 65500de8): every page that renders the window docks, through lab-page.tsx's row (the
 *    tool's <main> and the window side by side), with the private lab's Translation lab behind FounderGate too
 *  - one chat state: the conversation lives in ai-chat.ts's one store; the window is rendered once per page (the app shell, or a lab page),
 *    in the row beside the reading, so docking only changes its frame (never a second window, never a remount)
 *  - room: docked, it is an in-flow flex item (not fixed) in the reading's row, after the side panels' Dock
 *  - the docked width is kept within bounds, and within the room left: the reading keeps READING_MIN_W beside the
 *    Library list and the side panels; with no room for the minimum it floats (dock-layout.ts, ai-dock.ts)
 *  - one rule for the window and the app shell (useAiDockLayout); the width drag saves once, on letting go
 *  - nothing newer than Safari 15.6 can run (no :has(), container units, structuredClone, Array.at, etc. in the change)
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { AI_DOCK_MIN_W, aiDockMax, clampDockW, listFolds, LIST_W, READING_MIN_W, sideDockWidth } from "../src/lib/dock-layout";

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
const rule = src("src/lib/ai-dock.ts");
const layoutSrc = src("src/lib/dock-layout.ts");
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
truthy("canDock = dockable and the shared rule", /const canDock = !!dockable && layout\.canDock;/.test(win));
truthy("the rule: wide, the dock query and room for the minimum", /const canDock = wide && dockWide && maxW >= AI_DOCK_MIN_W;/.test(rule));
truthy("one rule: the window uses useAiDockLayout", win.includes("useAiDockLayout("));
truthy("one rule: the app shell uses useAiDockLayout", shell.includes("useAiDockLayout()"));
check("no second copy of the dock query in the window or the shell", [/AI_DOCK_QUERY/.test(win), /AI_DOCK_QUERY/.test(shell)], [false, false]);
truthy("docked only where it can dock", /const docked = canDock && chat\.docked;/.test(win));
truthy("dock query: a desktop width", /AI_DOCK_QUERY = "\(min-width: 1024px\) and \(min-height: 501px\)"/.test(layoutSrc));
truthy("dock query read with a false server value (phones never start docked)", rule.includes("useMediaQuery(AI_DOCK_QUERY, false)"));
truthy("dockable defaults to false", win.includes("dockable = false"));
check("dockable is a yes or the lab page's row", /dockable\?: boolean \| "page"/.test(win), true);

/* ---------- every page with Ask AI docks (hub 65500de8) ---------- */
const walk = (dir: string): string[] =>
  readdirSync(new URL(`../${dir}`, import.meta.url)).flatMap((n) => {
    const rel = `${dir}/${n}`;
    return statSync(new URL(`../${rel}`, import.meta.url)).isDirectory() ? walk(rel) : /\.tsx?$/.test(n) ? [rel] : [];
  });
const renderers = walk("src").filter((p) => /<AiWindow[\s/>]/.test(src(p)));
check("only the app shell and the lab page render the window", renderers.sort(), ["src/components/app-shell.tsx", "src/components/lab-page.tsx"]);
const lab = src("src/components/lab-page.tsx");
check("the lab page renders it once, dockable in its row", (lab.match(/<AiWindow[\s/>]/g) ?? []).length === 1 && lab.includes('<AiWindow dockable="page" />'), true);
truthy("lab row: the tool's main narrows (min-w-0 flex-1) and scrolls, then the window", /<div className="flex h-app">\s*<main className="h-full min-w-0 flex-1 overflow-y-auto bg-paper">\{children\}<\/main>[\s\S]*<AiWindow dockable="page" \/>[\s\S]*<\/div>/.test(lab));
const LAB_TOOLS = ["echoes", "layers-view", "word-journeys", "translation-lab"];
for (const t of LAB_TOOLS) {
  const s = src(`src/components/${t}.tsx`);
  truthy(`${t}: drawn in LabPage`, s.includes('import { LabPage } from "./lab-page";') && /<LabPage>/.test(s) && /<\/LabPage>/.test(s));
  check(`${t}: no window of its own, no h-app main of its own`, [/<AiWindow[\s/>]/.test(s), /<main className="h-app/.test(s)], [false, false]);
}
// the lab tools that open Ask AI (openAi / askAboutVerse) all have the window
const openers = walk("src/components").filter((p) => /[^\w](openAi|askAboutVerse)\(/.test(src(p)));
for (const t of LAB_TOOLS.filter((t) => openers.includes(`src/components/${t}.tsx`))) truthy(`${t} opens Ask AI and has the window`, src(`src/components/${t}.tsx`).includes("<LabPage>"));
// the private lab: Translation lab loads behind FounderGate and still uses the row
const gate = src("src/components/founder-gate.tsx");
truthy("Translation lab is loaded behind FounderGate", gate.includes('"translation-lab": () => import("./translation-lab")'));
truthy("the page scope: no side panels or Library list counted", rule.includes('scope === "page" ? 0') && rule.includes('list: scope === "shell"'));
truthy("the window passes its scope", win.includes('useAiDockLayout(dockable === "page" ? "page" : "shell")'));
check("a lab page at 1024 px: room to dock (no list, no side panels)", aiDockMax({ vw: 1024, sideW: 0, sidePanel: false, list: false }) >= AI_DOCK_MIN_W, true);
for (const vw of [1024, 1280, 1920]) {
  const w = clampDockW(9999, aiDockMax({ vw, sideW: 0, sidePanel: false, list: false }));
  truthy(`a lab page at ${vw} px keeps the tool at ${READING_MIN_W}px or more`, vw - w >= READING_MIN_W);
}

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
truthy("the app shell watches only a yes / no (no re-render per streamed word)", rule.includes("useAiDockShowing()") && !/\buseAiChat\(/.test(shell) && !/\buseAiChat\(/.test(rule));

/* ---------- room for the reading ---------- */
truthy("docked: in flow, shrink-0 (takes room like the Dock), not fixed", /docked\s*\?\s*"relative shrink-0 border-l border-line"/.test(win));
truthy("floating: fixed", /: `fixed z-40 border/.test(win));
truthy("docked: its width", /const frame = docked\s*\?\s*\{ width: dockW \}/.test(win));
truthy("docked: no dragging the title bar", /onPointerDown=\{docked \? undefined :/.test(win));
truthy("docked: the app shell folds the list by the shared rule", /listFolds\(\{ vw, sidePanel: [^}]*aiDocked \}\)/.test(shell));
check("list: a side panel under 1100 folds it", listFolds({ vw: 1050, sidePanel: true, aiDocked: false }), true);
check("list: the helper alone at 1200 keeps it", listFolds({ vw: 1200, sidePanel: false, aiDocked: true }), false);
check("list: both at 1400 fold it", listFolds({ vw: 1400, sidePanel: true, aiDocked: true }), true);
check("list: both at 1600 keep it", listFolds({ vw: 1600, sidePanel: true, aiDocked: true }), false);

/* ---------- the reading keeps its room ---------- */
// Every case: Library list (if it stays) + side panels + the docked helper at its widest + READING_MIN_W fits the screen.
for (const vw of [1024, 1100, 1280, 1440, 1500, 1680, 1920, 2560])
  for (const count of [0, 1, 2, 3])
    for (const split of [false, true])
      for (const each of [null, 260, 500, 900]) {
        const sideW = sideDockWidth({ count, split, each, vw });
        const max = aiDockMax({ vw, sideW, sidePanel: count > 0 });
        if (max < AI_DOCK_MIN_W) continue; // floats: nothing to check beside the reading
        const list = listFolds({ vw, sidePanel: count > 0, aiDocked: true }) ? 0 : LIST_W;
        const w = clampDockW(9999, max);
        const reading = vw - list - sideW - w;
        if (reading < READING_MIN_W) check(`reading keeps ${READING_MIN_W}px (vw ${vw}, ${count} panels, split ${split}, each ${each})`, reading, `>= ${READING_MIN_W}`);
        else passed++;
      }
check("1024 px, one 384 px side panel: no room, it floats", aiDockMax({ vw: 1024, sideW: sideDockWidth({ count: 1, split: false, each: null, vw: 1024 }), sidePanel: true }) < AI_DOCK_MIN_W, true);
check("1024 px, no side panel: it docks", aiDockMax({ vw: 1024, sideW: 0, sidePanel: false }) >= AI_DOCK_MIN_W, true);
check("1440 px, one side panel: room for the default 400", clampDockW(null, aiDockMax({ vw: 1440, sideW: 384, sidePanel: true })), 400);
check("side panels' width: one panel", sideDockWidth({ count: 1, split: false, each: null, vw: 1440 }), 384);
check("side panels' width: one panel, capped at 60%", sideDockWidth({ count: 1, split: false, each: 900, vw: 1000 }), 600);
check("side panels' width: two side by side", sideDockWidth({ count: 2, split: true, each: 300, vw: 1440 }), 600);
check("side panels' width: none", sideDockWidth({ count: 0, split: false, each: null, vw: 1440 }), 0);
truthy("Dock's CSS width matches sideDockWidth's", shell.includes("min(${each * cols}px, max(50vw, calc(100vw - 44rem)))") && shell.includes("min(${each}px, 60vw)") && layoutSrc.includes("Math.max(vw * 0.5, vw - 704)") && layoutSrc.includes("Math.min(w, vw * 0.6)"));

/* ---------- the width drag ---------- */
truthy("drag: the width lives in local state while dragging", /setDragW\(cur\)/.test(win));
truthy("drag: saved once, on letting go", /const onUp = \(\) => \{\s*setAiDockW\(cur\);\s*setDragW\(null\);/.test(win));
check("drag: nothing saved while moving", /const onMove = [^;]*;[\s\S]{0,200}?setAiDockW[\s\S]{0,40}?const onUp/.test(win.slice(win.indexOf("const dockResize"))), false);
truthy("width from the first render (no effect-set 1280)", rule.includes("() => window.innerWidth") && !/useState\(1280\)/.test(win));

/* ---------- width bounds ---------- */
check("default width", clampDockW(null, 640), 400);
check("never under the minimum", clampDockW(100, 640), 300);
check("within the room left", clampDockW(900, 540), 540);
check("at most 640 px", aiDockMax({ vw: 2560, sideW: 0, sidePanel: false }), 640);
check("at most 45% of the screen", aiDockMax({ vw: 1200, sideW: 0, sidePanel: false }), 528);

/* ---------- old Safari ---------- */
const changed = [win, shell, store, rule, layoutSrc].join("\n");
for (const [name, re] of [
  ["structuredClone", /structuredClone\(/],
  ["Array.prototype.at", /\.at\(-?\d/],
  ["Object.hasOwn", /Object\.hasOwn\(/],
  [":has()", /:has\(/],
  ["dvw/svw units in the dock", /\d(dvw|svw|lvw)\b/],
] as const)
  check(`no ${name}`, re.test(changed), false);

// Container queries (@container, Safari 16+): none in the helper's window or its dock rule. (The side panels' Dock tabs
// in app-shell.tsx have used them since before the dock, so the shell is not checked here; on Safari 15.6 those tabs
// should keep just their icons, with no small close X.)
check("no container queries in the helper's window or the dock rule", /@container|@min-\[/.test([win, rule, layoutSrc, store].join("\n")), false);

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
