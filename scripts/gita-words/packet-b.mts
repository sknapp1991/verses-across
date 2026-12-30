/**
 * Pass B's packet: every surface word of chapter 2 with its place, its Devanagari and a mechanical IAST, plus Besant's
 * English verse for sense. Nothing from DCS. Writes workbench/gita-word-numbers/rounds/b-claude/packet.txt.
 *   npx tsx scripts/gita-words/packet-b.mts
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { iast, rel, verses, WB, words } from "./lib.mjs";

const en = new Map<string, string>(
  (JSON.parse(readFileSync(rel("data", "texts", "gita", "besant", "gita", "2.json"), "utf8")).verses as { v: string; t: string }[]).map((v) => [v.v, v.t]),
);
const out: string[] = [];
for (const v of verses()) {
  out.push(`## 2:${v.v}`, `Devanagari: ${v.t}`, `IAST: ${iast(v.t)}`, `Besant (English, for sense only): ${en.get(v.v) ?? ""}`);
  for (const w of words(v.t)) out.push(`${v.v}:${w.i}\t${w.w}\t${iast(w.w)}`);
  out.push("");
}
const dir = path.join(WB, "rounds", "b-claude");
mkdirSync(dir, { recursive: true });
writeFileSync(path.join(dir, "packet.txt"), out.join("\n"));
console.log(`packet: ${out.filter((l) => /^\d+:\d+\t/.test(l)).length} words`);
