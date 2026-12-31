/**
 * Round l of the Gita word numbers (workbench/gita-word-numbers/rounds/l-here-senses/; METHOD-CHANGES 13 and
 * chapters-1-3-6/METHOD-CHANGES 4): per-place senses. An entry whose short meaning has several parts that are different
 * senses ("even; also") gets a short "here" meaning at each place, so the card can say what the word means in this verse.
 * One round for chapters 1-6 (shared entries' places span both records).
 *   npx tsx scripts/gita-words/here.mts packets [parts]   entries with a several-part short meaning, with their places
 *   npx tsx scripts/gita-words/here.mts apply             rulings -> here.tsv (+ scan.tsv: here meanings to read on the scan)
 *   npx tsx scripts/gita-words/here.mts apply-scan        the scan rulings -> here.tsv (final)
 *   npx tsx scripts/gita-words/here.mts build             data/strongs/sanskrit/gita.here.json for the chapters wired now
 * Places: "ch:v:i" (chapter 2's too: "2:13:2").
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { iast, rel, rng as rngOf, sha256, WB } from "./lib.mjs";
const sha = (f: string) => sha256(readFileSync(f));

const DIR = path.join(WB, "rounds", "l-here-senses");
const BWB = path.join(WB, "chapters-1-3-6");
const HERE = rel("data", "strongs", "sanskrit", "gita.here.json");
const TAGS = rel("data", "strongs", "sanskrit", "gita.json");
/** Later batch records' here meanings (each written by that record's own round l; only wired chapters are built). */
export const LATER_HERE = [path.join(WB, "chapters-7-12", "rounds", "l-here-senses", "here.tsv"), path.join(WB, "chapters-13-18", "rounds", "l-here-senses", "here.tsv")];
type Entry = { lemma: string; translit: string; gloss: string; def?: string; src: string; dcs?: number };
const tsv = (f: string) =>
  existsSync(f) ? readFileSync(f, "utf8").replace(/\r/g, "").split("\n").slice(1).filter((l) => l && !l.startsWith("#")).map((l) => l.split("\t")) : [];

/** Every place of chapters 1-6 with its members: "ch:v:i" -> [word, ids]. */
export function places(): Map<string, { word: string; ids: string[] }> {
  const m = new Map<string, { word: string; ids: string[] }>();
  for (const [at, word, comps] of tsv(path.join(WB, "current", "gita-2.tsv"))) m.set(`2:${at}`, { word, ids: comps.split("|").map((c) => c.split("=")[1]) });
  for (const ch of [1, 3, 4, 5, 6])
    for (const [at, word, comps] of tsv(path.join(BWB, "current", `gita-${ch}.tsv`))) m.set(at, { word, ids: comps.split("|").map((c) => c.split("=")[1]) });
  return m;
}
/** The dictionary the card would show if both records ship: chapter 2's, with the batch's entries over it. */
export function lexicon(): Record<string, Entry> {
  return { ...JSON.parse(readFileSync(rel("data", "lexicon", "sanskrit-va.json"), "utf8")), ...JSON.parse(readFileSync(path.join(BWB, "lexicon.json"), "utf8")) };
}
const parts = (g: string) => g.split(";").map((x) => x.trim()).filter(Boolean);

function packets(n: number) {
  const lex = lexicon();
  const where = new Map<string, string[]>();
  for (const [at, p] of places()) for (const id of new Set(p.ids)) (where.get(id) ?? where.set(id, []).get(id)!).push(`${at} ${p.word} (${iast(p.word)})`);
  const ids = [...where.keys()].filter((id) => parts(lex[id].gloss).length > 1).sort();
  // balance the parts by number of places
  const bins: { ids: string[]; n: number }[] = Array.from({ length: n }, () => ({ ids: [], n: 0 }));
  for (const id of [...ids].sort((a, b) => where.get(b)!.length - where.get(a)!.length)) {
    const b = bins.reduce((x, y) => (y.n < x.n ? y : x));
    b.ids.push(id), (b.n += where.get(id)!.length);
  }
  mkdirSync(DIR, { recursive: true });
  bins.forEach((b, k) => {
    const o: string[] = [];
    for (const id of b.ids.sort()) {
      const e = lex[id];
      o.push(`## ${id}  ${e.translit}  ${e.lemma}  (src ${e.src})`, `short meaning: ${e.gloss}`, `parts: ${parts(e.gloss).map((p, i) => `(${i + 1}) ${p}`).join("  ")}`);
      if (e.def) o.push(`longer meaning: ${e.def}`);
      o.push(`places (${where.get(id)!.length}):`, ...where.get(id)!.map((p) => `  ${p}`), "");
    }
    writeFileSync(path.join(DIR, `packet-${k + 1}.txt`), o.join("\n"));
  });
  console.log(`packets: ${ids.length} entries, ${ids.reduce((s, id) => s + where.get(id)!.length, 0)} places, in ${n} parts (${bins.map((b) => `${b.ids.length}/${b.n}`).join(", ")})`);
}

/** Rulings (rulings-<k>.tsv: id, at, decision, here, source, reason) -> here.tsv and scan.tsv. */
function apply() {
  const lex = lexicon();
  const pl = places();
  const out = ["at\tid\there\tsource\treason"];
  const scan = ["n\tat\tid\tlemma_iast\there\tshort_meaning"];
  const one = ["id\tdecision\treason"];
  const seen = new Set<string>();
  for (let k = 1; existsSync(path.join(DIR, `rulings-${k}.tsv`)); k++)
    for (const [id, at, decision, here, source, reason] of tsv(path.join(DIR, `rulings-${k}.tsv`)).map((r) => r.map((x) => (x ?? "").trim()))) {
      if (!lex[id]) throw new Error(`rulings-${k}: unknown id ${id}`);
      if (at === "*") {
        one.push([id, decision, reason].join("\t"));
        continue;
      }
      if (!["yes", "fix", "add"].includes(decision)) continue;
      if (!pl.get(at)?.ids.includes(id)) throw new Error(`rulings-${k}: ${id} is not a member at ${at}`);
      if (!here) throw new Error(`rulings-${k}: empty here meaning for ${id} at ${at}`);
      if (seen.has(`${at} ${id}`)) throw new Error(`rulings-${k}: ${id} at ${at} twice`);
      seen.add(`${at} ${id}`);
      out.push([at, id, here, source, reason].join("\t"));
      const own = [...parts(lex[id].gloss), ...(lex[id].def ?? "").split(";").map((x) => x.trim())].map((x) => x.toLowerCase());
      if (!own.includes(here.toLowerCase())) scan.push([scan.length, at, id, lex[id].translit, here, lex[id].gloss].join("\t"));
    }
  // every place of an entry ruled several must carry a here meaning (else the card is still half wrong there)
  const sev = new Set([...seen].map((k) => k.split(" ")[1]));
  for (const l of one.slice(1)) if (l.split("\t")[1] === "several") sev.add(l.split("\t")[0]);
  const gaps: string[] = [];
  for (const [at, p] of pl) for (const id of new Set(p.ids)) if (sev.has(id) && !seen.has(`${at} ${id}`)) gaps.push(`${id} ${lex[id].translit} at ${at}`);
  writeFileSync(path.join(DIR, "gaps.tsv"), ["place", ...gaps].join("\n") + "\n");
  if (gaps.length) console.log(`GAPS: ${gaps.length} places of several-sense entries without a here meaning (gaps.tsv): ${gaps.slice(0, 8).join("; ")}`);
  writeFileSync(path.join(DIR, "here-ruled.tsv"), out.join("\n") + "\n");
  writeFileSync(path.join(DIR, "one-sense.tsv"), one.join("\n") + "\n");
  // the scan list: one line per distinct (id, here meaning)
  const uniq = new Map<string, string[]>();
  for (const l of scan.slice(1)) {
    const f = l.split("\t");
    const k = `${f[2]}\t${f[4]}`;
    if (!uniq.has(k)) uniq.set(k, f);
    else uniq.get(k)![1] += ` ; ${f[1]}`;
  }
  writeFileSync(path.join(DIR, "scan.tsv"), ["id\tlemma_iast\there\tshort_meaning\tplaces", ...[...uniq.values()].map((f) => [f[2], f[3], f[4], f[5], f[1]].join("\t"))].join("\n") + "\n");
  console.log(`apply: ${out.length - 1} here meanings at places; ${one.length - 1} entries ruled one sense or other; ${uniq.size} distinct here meanings not in the entry's own wording -> scan.tsv`);
}

/** The scan ruling (scan-rulings.tsv: id, here, decision yes|fix|no, new_here, reason) -> here.tsv. */
function applyScan() {
  const r = new Map<string, string[]>();
  for (const f of tsv(path.join(DIR, "scan-rulings.tsv")).map((x) => x.map((y) => (y ?? "").trim()))) r.set(`${f[0]}\t${f[1]}`, f);
  const o = ["at\tid\there\tsource"];
  let dropped = 0, changed = 0;
  for (const [at, id, here, source] of tsv(path.join(DIR, "here-ruled.tsv"))) {
    const s = r.get(`${id}\t${here}`);
    if (s && s[2] === "no") {
      dropped++;
      continue;
    }
    const h = s && s[2] === "fix" && s[3] ? (changed++, s[3]) : here;
    o.push([at, id, h, s ? `${source}; scan ${s[2]}` : source].join("\t"));
  }
  // round n (rounds/n-fixes, METHOD-CHANGES 14): pronoun forms and loaded words, ruled (rulings-<k>.tsv: at, id,
  // decision, here; "-" = no here meaning), then the review's small fixes (fixes.tsv: at, id, here); later wins
  const N = path.join(WB, "rounds", "n-fixes");
  const byKey = new Map(o.slice(1).map((l) => [l.split("\t").slice(0, 2).join(" "), l]));
  const pl = places();
  let nSet = 0, nDel = 0;
  // an entry round l ruled several-sense keeps a here meaning at every place (removing one would show all its parts)
  const several = new Set(o.slice(1).map((l) => l.split("\t")[1]));
  const refused: string[] = [];
  const lexN = lexicon();
  const put = (at: string, id: string, h: string, src: string) => {
    if (!pl.get(at)?.ids.includes(id)) throw new Error(`round n: ${id} is not a member at ${at}`);
    const k = `${at} ${id}`;
    if (h === "-" && several.has(id) && parts(lexN[id].gloss).length > 1) refused.push(k);
    else if (h === "-") byKey.delete(k) && nDel++;
    else byKey.set(k, [at, id, h, src].join("\t")), nSet++;
  };
  for (let k = 1; existsSync(path.join(N, `rulings-${k}.tsv`)); k++)
    for (const [at, id, , h] of tsv(path.join(N, `rulings-${k}.tsv`)).map((r) => r.map((x) => (x ?? "").trim()))) if (h) put(at, id, h, "round n");
  for (const [at, id, h] of tsv(path.join(N, "fixes.tsv")).map((r) => r.map((x) => (x ?? "").trim()))) put(at, id, h, "round n review fix");
  const order = new Map([...pl.keys()].map((k, i) => [k, i]));
  const rows = [...byKey.values()].sort((a, b) => (order.get(a.split("\t")[0])! - order.get(b.split("\t")[0])!) || a.localeCompare(b));
  writeFileSync(path.join(DIR, "here.tsv"), [o[0], ...rows].join("\n") + "\n");
  writeFileSync(path.join(N, "refused-removals.tsv"), ["place id (a removal refused: several-sense entry)", ...refused].join("\n") + "\n");
  console.log(`apply-scan: ${refused.length} removals refused (refused-removals.tsv); ${o.length - 1} here meanings after round l (${changed} reworded, ${dropped} dropped after the scan); round n set ${nSet}, removed ${nDel}; now ${rows.length}`);
}

/** data/strongs/sanskrit/gita.here.json: { "ch:v": { "<word index>": { "<id>": "<here meaning>" } } }, only for the chapters wired now. */
export function buildHere() {
  const wired = new Set(Object.keys(JSON.parse(readFileSync(TAGS, "utf8"))).map((k) => k.split(":")[0]));
  const o: Record<string, Record<string, Record<string, string>>> = {};
  // chapters 1-6 (this round) and every later batch record's own round l (chapters-7-12/rounds/l-here-senses/here.tsv)
  const files = [path.join(DIR, "here.tsv"), ...LATER_HERE.filter((f) => existsSync(f))];
  for (const [at, id, here] of files.flatMap((f) => tsv(f))) {
    const [ch, v, i] = at.split(":");
    if (!wired.has(ch)) continue;
    ((o[`${ch}:${v}`] ??= {})[i] ??= {})[id] = here;
  }
  const keys = Object.keys(o).sort((a, b) => {
    const [ac, av] = a.split(":").map(Number), [bc, bv] = b.split(":").map(Number);
    return ac - bc || av - bv;
  });
  writeFileSync(HERE, "{\n" + keys.map((k) => `${JSON.stringify(k)}:${JSON.stringify(o[k])}`).join(",\n") + "\n}\n");
  console.log(`build: gita.here.json, ${keys.length} verses, chapters ${[...wired].sort().join(", ")}`);
}

/**
 * The repair samples (METHOD-CHANGES 13; chapters-1-3-6/METHOD-CHANGES 4): 30 surface words never drawn before, one
 * member each (as the first samples drew), with the meaning the card shows there (the here meaning, else the short one).
 */
function sampleWords(which: "batch" | "ch2" | "ch2n") {
  const SEED = { batch: "gita-ch1-3-6-mw-words-repair-2026-12-31", ch2: "gita2-mw-words-strict-2026-12-31", ch2n: "gita2-mw-words-round-n-2026-12-31" }[which];
  const dir = { batch: path.join(BWB, "rounds", "m-mw-sample-words-2"), ch2: path.join(WB, "rounds", "m-mw-sample-4"), ch2n: path.join(WB, "rounds", "n-mw-sample-5") }[which];
  if (existsSync(path.join(dir, "draw.json"))) throw new Error(`${which}: already drawn: never redraw`);
  // every place drawn before in this record's word samples (round g; for round n also round m)
  const drawn = new Set<string>(
    which === "batch"
      ? tsv(path.join(BWB, "rounds", "g-mw-sample", "items.tsv")).map((f) => f[1])
      : [...tsv(path.join(WB, "rounds", "g-mw-sample", "items.tsv")).map((f) => `2:${f[1]}`), ...(which === "ch2n" ? tsv(path.join(WB, "rounds", "m-mw-sample-4", "items.tsv")).map((f) => f[1]) : [])],
  );
  const lex = lexicon();
  const hereAt = new Map<string, string>();
  for (const [at, id, h] of tsv(path.join(DIR, "here.tsv"))) hereAt.set(`${at} ${id}`, h);
  const pool = [...places()].filter(([at, p]) => (which === "batch" ? !at.startsWith("2:") : at.startsWith("2:")) && p.ids.length && !drawn.has(at));
  const r = rngOf(SEED);
  const items = ["n\tat\tword\tcomponent\tid\tlemma_iast\tlemma_devanagari\there_meaning\tshort_meaning"];
  for (let n = 1; n <= 30 && pool.length; n++) {
    const [at, p] = pool.splice(Math.floor(r() * pool.length), 1)[0];
    const k = Math.floor(r() * p.ids.length);
    const id = p.ids[k];
    items.push([n, at, p.word, `${k + 1} of ${p.ids.length}`, id, lex[id].translit, lex[id].lemma, hereAt.get(`${at} ${id}`) ?? "", lex[id].gloss].join("\t"));
  }
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "items.tsv"), items.join("\n") + "\n");
  writeFileSync(
    path.join(dir, "draw.json"),
    JSON.stringify({ seed: SEED, drawnAt: new Date().toISOString(), poolRule: "surface words with ids, never drawn before (not among the first word sample's places)", notDrawnBefore: drawn.size, hereSha256: sha(path.join(DIR, "here.tsv")), items: items.slice(1).map((l) => l.split("\t").slice(1, 5).join(" ")) }, null, 1) + "\n",
  );
  console.log(`${which}: ${items.length - 1} items drawn (${drawn.size} places excluded)`);
}

const cmd = process.argv[2];
if (cmd === "sample-batch") sampleWords("batch");
else if (cmd === "sample-ch2") sampleWords("ch2");
else if (cmd === "sample-ch2-n") sampleWords("ch2n");
else if (cmd === "packets") packets(Number(process.argv[3] ?? 4));
else if (cmd === "apply") apply();
else if (cmd === "apply-scan") applyScan();
else if (cmd === "build") buildHere();
else if (cmd) console.log("unknown step", cmd);
