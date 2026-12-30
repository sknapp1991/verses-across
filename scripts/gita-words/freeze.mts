/**
 * Step "freeze" (run once, before any tagging): draws where the 20 planted errors go and what kind each is, writes that
 * answer key OUTSIDE the repo (~/.gita-word-plants/gita-2/key.json, published into the workbench after scoring), and
 * writes only its SHA-256 into workbench/gita-word-numbers/plants/key.sha256. Refuses to overwrite an existing key.
 *   npx tsx scripts/gita-words/freeze.mts
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { allWordKeys, draw, sha256, WB } from "./lib.mjs";

const KEY_DIR = path.join(os.homedir(), ".gita-word-plants", "gita-2");
const KEY = path.join(KEY_DIR, "key.json");
const bar = JSON.parse(readFileSync(path.join(WB, "passbar.json"), "utf8"));
if (existsSync(KEY)) {
  console.log(`key exists (not redrawn): ${KEY}\nsha256 ${sha256(readFileSync(KEY))}`);
  process.exit(0);
}
const kinds: string[] = [];
for (const [k, n] of Object.entries(bar.plants.kinds as Record<string, number>)) for (let i = 0; i < n; i++) kinds.push(k);
const keys = draw(allWordKeys(), kinds.length, bar.plants.seed);
const order = draw(kinds, kinds.length, `${bar.plants.seed}/kinds`);
const key = {
  about: "Gita ch 2 word numbers: where the planted errors go (verse:word index from 0) and their kind. Realised on the final tags by scripts/gita-words/run.mts plant, by the rules in passbar.json plants.rules.",
  seed: bar.plants.seed,
  drawnAt: new Date().toISOString(),
  plants: keys.map((k, i) => ({ n: i + 1, at: k, kind: order[i] })),
};
mkdirSync(KEY_DIR, { recursive: true });
const body = JSON.stringify(key, null, 1) + "\n";
writeFileSync(KEY, body);
mkdirSync(path.join(WB, "plants"), { recursive: true });
writeFileSync(path.join(WB, "plants", "key.sha256"), `${sha256(body)}  key.json (kept outside the repo until the full check is scored)\n`);
console.log(`wrote ${KEY}\nsha256 ${sha256(body)}`);
