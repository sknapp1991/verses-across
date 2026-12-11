// Run before every hub deploy: npx tsx hub/check-page-script.mts  (exits 1 if the page's script won't parse)
// Why (Dec 11): the page's script lives inside a template literal in src/page.ts, so \" and \n written there turn
// into a bare quote and a real line break in the browser. On Dec 10 one such line stopped the whole hub page from
// running for most of a day. Inside PAGE, write \\n for a newline in a JS string, and use “ ” or ' for quotes.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as page from "./src/page.ts";

const html = Object.values(page).filter((v): v is string => typeof v === "string" && v.includes("<script")).join("\n");
const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).filter((s) => s.trim());
const dir = mkdtempSync(join(tmpdir(), "hub-check-"));
let bad = 0;
scripts.forEach((s, i) => {
  const f = join(dir, `script-${i}.mjs`);
  writeFileSync(f, s);
  try {
    execFileSync(process.execPath, ["--check", f], { stdio: "pipe" });
  } catch (e) {
    bad++;
    console.error(`script ${i}: ${String((e as { stderr?: Buffer }).stderr ?? e).split("\n").slice(0, 6).join("\n")}`);
  }
});
rmSync(dir, { recursive: true, force: true });
console.log(`check-page-script: ${scripts.length} script(s), ${bad} broken`);
if (!scripts.length || bad) process.exit(1);
