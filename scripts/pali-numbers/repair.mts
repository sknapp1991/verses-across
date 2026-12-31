/**
 * Round q (workbench/dhammapada-word-numbers/rounds/q-repair/ROUND.md): the repair after the failed samples.
 *   npx tsx scripts/pali-numbers/repair.mts packets [n]   q1 review packets: every non-name entry, in Pali alphabetical
 *                                                         order, with its short meaning, its here meanings and places,
 *                                                         and the PED leaves where archive.org's OCR has it capitalised
 *   npx tsx scripts/pali-numbers/repair.mts changes       q2: every change of q1 in one list for the re-check
 *   npx tsx scripts/pali-numbers/repair.mts apply         q2's yes rulings -> gloss-fixes / here-fixes / retag / joins
 *   npx tsx scripts/pali-numbers/repair.mts freeze        q3: FROZEN.sha256 of current/lexicon.tsv and current/here.tsv
 * Reads the record's current/ files (run.mts finalize writes them). The PED OCR cache is ped-find.mts's (outside the repo).
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { sha256, WB } from "./lib.mjs";

// (round r reuses these steps in its own folder: ROUND=r-fable)
const Q = path.join(WB, "rounds", process.env.ROUND ?? "q-repair");
const rowsOf = (f: string) => {
  if (!existsSync(f)) return [] as Record<string, string>[];
  const ls = readFileSync(f, "utf8").replace(/^\uFEFF/, "").replace(/\r/g, "").split("\n");
  const head = ls[0].split("\t").map((h) => h.trim());
  return ls
    .slice(1)
    .filter((l) => l.trim() && !l.startsWith("#"))
    .map((l) => Object.fromEntries(l.split("\t").map((x, i) => [head[i] ?? `c${i}`, x.trim()])));
};
const qRows = (prefix: string): Record<string, string>[] =>
  readdirSync(Q)
    .filter((f) => f.startsWith(prefix) && f.endsWith(".tsv"))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
    .flatMap((f) => rowsOf(path.join(Q, f)).map((r) => ({ ...r, file: f })));
const tsv = (head: string[], rs: (string | number)[][]) => [head.join("\t"), ...rs.map((r) => r.join("\t"))].join("\n") + "\n";

/** Pali alphabetical order (a ā i ī u ū e o k kh g gh ṅ c ch j jh ñ ṭ ṭh ḍ ḍh ṇ t th d dh n p ph b bh m y r l v s h ḷ; ṁ as m). */
const ALPHA = "a ā i ī u ū e o k kh g gh ṅ c ch j jh ñ ṭ ṭh ḍ ḍh ṇ t th d dh n p ph b bh m y r l v s h ḷ".split(" ");
function sortKey(lemma: string): string {
  const s = lemma.toLowerCase().replace(/#\d$/, "").replace(/ṁ/g, "m");
  let out = "";
  for (let i = 0; i < s.length; ) {
    const two = s.slice(i, i + 2);
    const j = ALPHA.indexOf(two) >= 0 && two.length === 2 ? ALPHA.indexOf(two) : ALPHA.indexOf(s[i]);
    out += String.fromCharCode(65 + Math.max(0, j));
    i += ALPHA.indexOf(two) >= 0 && two.length === 2 ? 2 : 1;
  }
  return out;
}

/** The PED leaves where the OCR has the word capitalised (ped-find.mts's cache). */
function finder(): (w: string) => string {
  const DIR = path.join(os.homedir(), ".cache", "ped-pali");
  const ID = "palitextsocietys00pali";
  const text = gunzipSync(readFileSync(path.join(DIR, `${ID}_hocr_searchtext.txt.gz`))).toString("utf8");
  const index = JSON.parse(gunzipSync(readFileSync(path.join(DIR, `${ID}_hocr_pageindex.json.gz`))).toString("utf8")) as number[][];
  const pages = (JSON.parse(readFileSync(path.join(DIR, `${ID}_page_numbers.json`), "utf8")) as { pages: { pageNumber: string }[] }).pages;
  const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[ŋṁṃ]/g, "m").replace(/[^a-z]/g, "");
  const caps = new Map<string, number[]>();
  for (let l = 0; l < index.length - 1; l++) {
    const t = text.slice(index[l + 1][0], index[l + 1][1]);
    for (const tok of t.split(/\s+/)) if (/^[A-ZĀĪŪṬḌṆÑ]/.test(tok)) {
      const k = fold(tok);
      const a = caps.get(k) ?? [];
      if (!a.includes(l)) a.push(l);
      caps.set(k, a);
    }
  }
  return (w: string) => {
    const k = fold(w.replace(/#\d$/, ""));
    const hits = [...(caps.get(k) ?? []), ...(k.endsWith("in") ? (caps.get(k.replace(/in$/, "i")) ?? []) : []), ...(k.endsWith("ant") ? (caps.get(k.replace(/ant$/, "a")) ?? []) : [])];
    return hits.length ? [...new Set(hits)].slice(0, 4).map((l) => `n${l} (p.${pages[l]?.pageNumber ?? "?"})`).join(", ") : "no OCR hit: find by alphabet (ped-find.mts heads)";
  };
}

function packets() {
  const n = Number(process.argv[3] ?? 11);
  const lex = rowsOf(path.join(WB, "current", "lexicon.tsv"));
  const here = rowsOf(path.join(WB, "current", "here.tsv"));
  const wordAt = new Map(rowsOf(path.join(WB, "current", "dhp.tsv")).map((r) => [r.at, r.word]));
  const byId = new Map<string, Map<string, string[]>>();
  for (const h of here) {
    const m = byId.get(h.id) ?? new Map<string, string[]>();
    m.set(h.here, [...(m.get(h.here) ?? []), `${h.at}#${h.k}=${wordAt.get(h.at)}`]);
    byId.set(h.id, m);
  }
  const find = finder();
  const todo = lex.filter((l) => l.pos !== "NAME").sort((a, b) => (sortKey(a.lemma) < sortKey(b.lemma) ? -1 : 1));
  const size = Math.ceil(todo.length / n);
  for (let g = 0; g < n; g++) {
    const lines = [
      `# Review packet ${g + 1}: entries in Pali alphabetical order. Each: id<TAB>lemma~pos<TAB>count<TAB>short meaning<TAB>PED leaves where the OCR has it capitalised`,
      "#   then each here meaning shown at its places: chapter:verse:word#component=printed word (the verse number is the Dh number the PED cites)",
      "",
    ];
    for (const l of todo.slice(g * size, (g + 1) * size)) {
      lines.push(`${l.id}\t${l.lemma}~${l.pos}\t${l.count}\t${l.gloss}\t${find(l.lemma)}`);
      for (const [h, ats] of byId.get(l.id) ?? []) lines.push(`    here "${h}" at ${ats.join(" ")}`);
    }
    writeFileSync(path.join(Q, `packet-${g + 1}.txt`), lines.join("\n") + "\n");
  }
  console.log(`q1: ${todo.length} entries in ${n} packets (${lex.length - todo.length} names left out)`);
}

/** q2: every change of q1, with a stable number (kind letter, packet, row: g3.12), in changes.tsv and changes-P.tsv. */
function changes() {
  const out: (string | number)[][] = [];
  const num = (r: Record<string, string>, k: string, i: number) => `${k}${/-(\d+)\.tsv$/.exec(r.file)![1]}.${i}`;
  const per = (rs: Record<string, string>[], f: (r: Record<string, string>, i: number) => void) => {
    const seen = new Map<string, number>();
    for (const r of rs) {
      const i = (seen.get(r.file) ?? 0) + 1;
      seen.set(r.file, i);
      f(r, i);
    }
  };
  per(qRows("review-"), (r, i) => r.new_gloss && r.new_gloss !== r.old_gloss && out.push([num(r, "g", i), "gloss", r.id, `${r.lemma}~${r.pos}`, "", r.old_gloss, r.new_gloss, r.ped, r.reason, r.file]));
  per(qRows("here-fixes-"), (r, i) => out.push([num(r, "h", i), "here", "", `${r.lemma}~${r.pos}`, `${r.at}#${r.k}`, r.old ?? "", r.here, r.ped, r.reason, r.file]));
  per(qRows("retag-"), (r, i) => out.push([num(r, "r", i), "retag", "", r.from ?? "", `${r.at}#${r.k}`, r.from ?? "", r.to, r.ped, r.reason, r.file]));
  per(qRows("joins-"), (r, i) => out.push([num(r, "j", i), "join", "", r.from, "", r.from, r.to, r.ped, r.reason, r.file]));
  per(qRows("words-"), (r, i) => out.push([num(r, "w", i), "word", "", "", r.at, r.old ?? "", r.components, r.ped, r.reason, r.file]));
  const head = ["n", "kind", "id", "lemma", "place", "old", "new", "ped", "reason", "from_file"];
  writeFileSync(path.join(Q, "changes.tsv"), tsv(head, out));
  const byP = new Map<string, (string | number)[][]>();
  for (const r of out) {
    const p = /-(\d+)\.tsv$/.exec(String(r[9]))![1];
    byP.set(p, [...(byP.get(p) ?? []), r]);
  }
  for (const [p, rs] of byP) writeFileSync(path.join(Q, `changes-${p}.tsv`), tsv(head, rs));
  console.log(`q2: ${out.length} changes in ${byP.size} packets`);
}

/** q2's yes rulings (recheck-*.tsv: n, ruling, fixed_new, reason) -> the files run.mts reads. */
function apply() {
  const ch = new Map(rowsOf(path.join(Q, "changes.tsv")).map((r) => [r.n, r]));
  const rul = qRows("recheck-");
  const yes = rul.filter((r) => r.ruling === "yes" || r.ruling === "fix");
  const val = (r: Record<string, string>) => (r.ruling === "fix" && r.fixed_new ? r.fixed_new : ch.get(r.n)!.new);
  const g: string[][] = [], h: string[][] = [], t: string[][] = [], j: string[][] = [], w: string[][] = [];
  for (const r of yes) {
    const c = ch.get(r.n);
    if (!c) throw new Error(`recheck n=${r.n} is not a change`);
    const [lemma, pos] = c.lemma.split("~");
    if (c.kind === "gloss") g.push([lemma, pos, val(r), c.reason]);
    else if (c.kind === "here") {
      const [at, k] = c.place.split("#");
      h.push([at, k, lemma, pos, val(r), c.reason]);
    } else if (c.kind === "retag") {
      const [at, k] = c.place.split("#");
      t.push([at, k, val(r), c.reason]);
    } else if (c.kind === "join") j.push([c.old, val(r), c.reason]);
    else if (c.kind === "word") w.push([c.place, val(r), c.reason]);
  }
  const missing = [...ch.keys()].filter((n) => !rul.some((r) => r.n === n));
  if (missing.length) throw new Error(`not ruled: ${missing.slice(0, 20).join(", ")}`);
  writeFileSync(path.join(Q, "applied-gloss.tsv"), tsv(["lemma", "pos", "gloss", "reason"], g));
  writeFileSync(path.join(Q, "applied-here.tsv"), tsv(["at", "k", "lemma", "pos", "here", "reason"], h));
  writeFileSync(path.join(Q, "applied-retag.tsv"), tsv(["at", "k", "to", "reason"], t));
  writeFileSync(path.join(Q, "applied-joins.tsv"), tsv(["from", "to", "reason"], j));
  if (w.length) writeFileSync(path.join(Q, "applied-words.tsv"), tsv(["at", "components", "reason"], w));
  console.log(`apply: ${rul.length} ruled, ${yes.length} yes: ${g.length} meanings, ${h.length} here, ${t.length} retags, ${j.length} joins, ${w.length} words`);
}

function freeze() {
  const f = path.join(Q, "FROZEN.sha256");
  if (existsSync(f)) throw new Error("already frozen");
  const files = ["current/lexicon.tsv", "current/here.tsv", "current/dhp.tsv"];
  writeFileSync(f, files.map((x) => `${sha256(readFileSync(path.join(WB, x)))} *${x}`).join("\n") + `\n# taken ${new Date().toISOString()}, after every repair fix, before either new draw\n`);
  console.log(readFileSync(f, "utf8"));
}

const steps: Record<string, () => void> = { packets, changes, apply, freeze };
const s = process.argv[2] ?? "";
if (!steps[s]) {
  console.error(`one of ${Object.keys(steps).join(", ")}`);
  process.exit(1);
}
steps[s]();
