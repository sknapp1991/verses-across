/**
 * Headless Edge for the preview scripts, safely (Fable, Dec 24). Edge picks its own free DevTools port
 * (--remote-debugging-port=0) and writes it, with its browser endpoint's path, to <profile>/DevToolsActivePort; the
 * script talks only to that endpoint, and checks the browser behind it is the one it spawned. A fixed or random port
 * could land on another browser's (the owner's own, or another session's: 9222 is the usual one), and the scripts close
 * tabs.
 *
 *   const { edge, pageWs } = await launchEdge(EDGE, path.join(tmp, "edge"));
 */
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";

/** Sign-in pages headless Edge sometimes opens of its own (a claude.ai one seen Dec 24), which take the front and stall
 * the page under test. The only pages a preview may close that it didn't open itself; and only in its own Edge. */
export const SIGNIN_PAGE = /^https:\/\/(claude\.ai\/oauth\/authorize|login\.microsoftonline\.com|login\.live\.com)/;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Start headless Edge on a profile of its own; resolves with the process, its port and its first page's endpoint. */
export async function launchEdge(exe: string, profileDir: string, extraArgs: string[] = []): Promise<{ edge: ChildProcess; port: number; browserWs: string; pageWs: string }> {
  mkdirSync(profileDir, { recursive: true });
  const portFile = path.join(profileDir, "DevToolsActivePort");
  // (a file left by an earlier run would point at a port that is no longer ours)
  if (existsSync(portFile)) rmSync(portFile);
  const edge = spawn(exe, ["--headless=new", "--disable-gpu", "--remote-debugging-port=0", `--user-data-dir=${profileDir}`, "--no-first-run", ...extraArgs, "about:blank"], { stdio: "ignore" });
  let exited = false;
  edge.once("exit", () => (exited = true));
  let lines: string[] = [];
  for (let i = 0; i < 100 && lines.length < 2; i++) {
    if (exited) throw new Error("Edge exited before it opened its DevTools port (is this profile already in use?)");
    await sleep(150);
    if (existsSync(portFile)) lines = readFileSync(portFile, "utf8").split(/\r?\n/).filter(Boolean);
  }
  if (lines.length < 2) {
    edge.kill();
    throw new Error("Edge wrote no DevToolsActivePort");
  }
  const port = Number(lines[0]);
  const browserPath = lines[1];
  // the browser on that port must be the one that wrote the file: its endpoint path is unique to this launch
  const ver = (await fetch(`http://127.0.0.1:${port}/json/version`).then((r) => r.json())) as { webSocketDebuggerUrl: string };
  if (!ver.webSocketDebuggerUrl || !ver.webSocketDebuggerUrl.endsWith(browserPath)) {
    edge.kill();
    throw new Error(`port ${port} is not the Edge this script started`);
  }
  let pageWs = "";
  for (let i = 0; i < 40 && !pageWs; i++) {
    const list = (await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json(), () => [])) as { type: string; webSocketDebuggerUrl: string }[];
    pageWs = list.filter((t) => t.type === "page" && t.webSocketDebuggerUrl.indexOf(`ws://127.0.0.1:${port}/`) === 0)[0]?.webSocketDebuggerUrl ?? "";
    if (!pageWs) await sleep(150);
  }
  if (!pageWs) {
    edge.kill();
    throw new Error("Edge opened no page");
  }
  return { edge, port, browserWs: ver.webSocketDebuggerUrl, pageWs };
}
