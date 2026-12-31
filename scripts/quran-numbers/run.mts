/**
 * Word numbers for the Quran's Juz ʿAmma (surahs 78-114): every step of workbench/quran-word-numbers/ that a script does.
 *   npx tsx scripts/quran-numbers/run.mts <step>
 * Steps, in order: info | step0 | freeze | packets | compare | rule-packets | finalize (after each round from d on) |
 * gloss-packet | here-packets | check-packets | score | lane-draw | place-draw | build
 * Record and rules: workbench/quran-word-numbers/FORMAT.md and passbar.json.
 *
 * The final tags are layered: a word's components are the check fixes' (h), else the rulings' (d), else pass A's (the
 * two passes agreed); lemma joins (e) are applied to them; meanings come from e (and h's meaning fixes), per-place
 * meanings from f (and h's).
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { allWords, at, draw, idKey, lemmaKey, parseComps, pickthallFile, readTags, rel, rng, rootKey, sha256, SURAHS, textHash, verses, WB, words, type Comp, type TagRow } from "./lib.mjs";
import { translit } from "../quran-words/lib.mjs";

const step = process.argv[2] ?? "info";
const bar = JSON.parse(readFileSync(path.join(WB, "passbar.json"), "utf8"));
const W = (...p: string[]) => path.join(WB, ...p);
const write = (f: string, body: string) => {
  mkdirSync(path.dirname(f), { recursive: true });
  writeFileSync(f, body);
};
const tsv = (head: string[], rs: (string | number)[][]) => [head.join("\t"), ...rs.map((r) => r.join("\t"))].join("\n") + "\n";
/** Rows of a tab-separated file with a header, as objects; lines starting with # are skipped. */
function rows(f: string): Record<string, string>[] {
  if (!existsSync(f)) return [];
  const ls = readFileSync(f, "utf8").replace(/^\uFEFF/, "").replace(/\r/g, "").split("\n");
  const head = ls[0].split("\t").map((h) => h.trim());
  return ls
    .slice(1)
    .filter((l) => l.trim() && !l.startsWith("#"))
    .map((l) => Object.fromEntries(l.split("\t").map((x, i) => [head[i] ?? `c${i}`, x.trim()])));
}
/** Every rows() of the files in a round folder whose names start with prefix. */
const roundRows = (round: string, prefix: string) =>
  existsSync(W("rounds", round))
    ? readdirSync(W("rounds", round))
        .filter((f) => f.startsWith(prefix) && f.endsWith(".tsv"))
        .sort()
        .flatMap((f) => rows(W("rounds", round, f)))
    : [];
const KEY_DIR = path.join(os.homedir(), ".quran-word-plants", "juz-amma");
const KEY = path.join(KEY_DIR, "key.json");
const all = allWords();
const byAt = new Map(all.map((w) => [at(w), w]));
const verseText = new Map<string, string>();
for (const s of SURAHS) for (const vv of verses(s)) verseText.set(`${s}:${vv.v}`, vv.t);
const pickthall = new Map<string, string>();
for (const s of SURAHS) for (const vv of JSON.parse(readFileSync(pickthallFile(s), "utf8")).verses as { v: string; t: string }[]) pickthall.set(`${s}:${vv.v}`, vv.t);
const verseOf = (a: string) => a.split(":").slice(0, 2).join(":");
const fmt = (cs: Comp[]) => cs.map((c) => `${c.lemma}~${c.root}~${c.pos}`).join("|");

/** The surahs in each tagging packet (about 500-700 words each). */
const PACKETS: [number, number][] = [
  [78, 80],
  [81, 85],
  [86, 92],
  [93, 114],
];
const packetOf = (s: number) => PACKETS.findIndex(([a, z]) => s >= a && s <= z) + 1;

function info() {
  console.log(`text ${textHash()}`);
  console.log(`pickthall ${sha256(SURAHS.map((s) => sha256(readFileSync(pickthallFile(s)))).join("\n") + "\n")}`);
  console.log(`words ${all.length}, verses ${verseText.size}`);
}

/** Step 0: the words join back to Tanzil's verses exactly (nothing dropped, nothing changed), and what was left out. */
function step0() {
  let bad = 0;
  const leftOut: Record<string, number> = {};
  for (const s of SURAHS)
    for (const vv of verses(s)) {
      const toks = vv.t.split(" ");
      if (toks.join(" ") !== vv.t) bad++;
      for (const t of toks) if (!words(s, { v: vv.v, t }).length) leftOut[t] = (leftOut[t] ?? 0) + 1;
      const ws = words(s, vv).map((w) => w.w);
      if (ws.join(" ") !== toks.filter((t) => words(s, { v: vv.v, t }).length).join(" ")) bad++;
    }
  const out = { textSha256: textHash(), surahs: `${SURAHS[0]}-${SURAHS.at(-1)}`, words: all.length, versesThatDoNotJoinBack: bad, tokensThatAreNotWords: leftOut };
  write(W("step0", "text.json"), JSON.stringify(out, null, 1) + "\n");
  console.log(out);
}

/** Freeze: draw the 20 plant places and kinds, key OUTSIDE the repo, its hash in plants/key.sha256, then freeze.sha256. */
function freeze() {
  if (existsSync(W("freeze.sha256"))) throw new Error("already frozen");
  if (!existsSync(KEY)) {
    const kinds: string[] = [];
    for (const [k, n] of Object.entries(bar.plants.kinds as Record<string, number>)) for (let i = 0; i < n; i++) kinds.push(k);
    const places = draw(all.map(at), kinds.length, bar.plants.seed);
    const order = draw(kinds, kinds.length, `${bar.plants.seed}/kinds`);
    const key = {
      about: "Quran Juz ʿAmma word numbers: where the planted errors go (surah:verse:word from 0) and their kind. Realised on the final tags by scripts/quran-numbers/run.mts check-packets, by the rules in passbar.json plants.rules.",
      seed: bar.plants.seed,
      drawnAt: new Date().toISOString(),
      plants: places.map((p, i) => ({ n: i + 1, at: p, kind: order[i] })),
    };
    mkdirSync(KEY_DIR, { recursive: true });
    writeFileSync(KEY, JSON.stringify(key, null, 1) + "\n");
  }
  write(W("plants", "key.sha256"), `${sha256(readFileSync(KEY))}  key.json (kept outside the repo until the full check is scored)\n`);
  const files = ["README.md", "FORMAT.md", "passbar.json", "SOURCES.md", "plants/key.sha256"];
  write(W("freeze.sha256"), files.map((f) => `${sha256(readFileSync(W(f)))} *${f}`).join("\n") + `\n# taken ${new Date().toISOString()}, before any tagging\n`);
  console.log(readFileSync(W("freeze.sha256"), "utf8"));
}

/** The packets both passes read: each verse in full, then its words numbered. Arabic only. */
function packets() {
  PACKETS.forEach(([a, z], k) => {
    const lines: string[] = [`# Packet ${k + 1}: surahs ${a}-${z}. Each verse, then its words: place<TAB>word.`, ""];
    for (let s = a; s <= z; s++)
      for (const vv of verses(s)) {
        lines.push(`## ${s}:${vv.v}  ${vv.t}`);
        for (const w of words(s, vv)) lines.push(`${at(w)}\t${w.w}`);
        lines.push("");
      }
    for (const r of ["a-pass-a", "b-pass-b"]) write(W("rounds", r, `packet-${k + 1}.txt`), lines.join("\n"));
  });
  console.log(`packets: ${PACKETS.length} (same in a-pass-a and b-pass-b)`);
}

/** Read one pass's tags (all its tags-N.tsv files), checking every word is there exactly once and well formed. */
function readPass(dir: string, quiet = false): Map<string, TagRow> {
  const out = new Map<string, TagRow>();
  PACKETS.forEach((_, k) => {
    const f = W("rounds", dir, `tags-${k + 1}.tsv`);
    if (!existsSync(f)) throw new Error(`missing ${f}`);
    for (const [a, r] of readTags(f)) {
      if (out.has(a)) throw new Error(`${dir}: ${a} twice`);
      out.set(a, r);
    }
  });
  const problems: string[] = [];
  let typed = 0;
  for (const w of all) {
    const r = out.get(at(w));
    if (!r) problems.push(`${at(w)} missing`);
    else {
      if (r.word.normalize("NFC") !== w.w.normalize("NFC")) typed++;
      const cs = parseComps(r.comps);
      if (!cs.length) problems.push(`${at(w)} no components`);
      for (const c of cs) if (!c.lemma || !lemmaKey(c.lemma) || !["N", "V", "P", "PRON", "NAME"].includes(c.pos)) problems.push(`${at(w)} bad component ${JSON.stringify(c)}`);
    }
  }
  for (const a of out.keys()) if (!byAt.has(a)) problems.push(`${a} is not a word of the text`);
  if (!quiet) {
    if (typed) console.error(`${dir}: ${typed} words retyped (not byte-equal to the text; the place decides, the text's word is used)`);
    if (problems.length) {
      console.error(`${dir}: ${problems.length} problems`);
      for (const p of problems.slice(0, 30)) console.error(`  ${p}`);
    }
  }
  if (problems.length) throw new Error(`${dir}: fix the problems above first`);
  return out;
}

function compare() {
  const A = readPass("a-pass-a");
  const B = readPass("b-pass-b");
  let comps = 0, same = 0, strict = 0, rootN = 0, rootSame = 0, wordsSame = 0;
  const dis: (string | number)[][] = [];
  for (const w of all) {
    const a = parseComps(A.get(at(w))!.comps);
    const b = parseComps(B.get(at(w))!.comps);
    const bKeys = b.map((c) => lemmaKey(c.lemma));
    const bIds = b.map((c) => idKey(c.lemma, c.pos));
    let ok = true;
    for (const c of a) {
      comps++;
      const j = bKeys.indexOf(lemmaKey(c.lemma));
      if (bIds.includes(idKey(c.lemma, c.pos))) strict++;
      else ok = false;
      if (j >= 0) {
        same++;
        if (c.pos === "N" || c.pos === "V") {
          rootN++;
          if (rootKey(c.root) === rootKey(b[j].root)) rootSame++;
          else ok = false;
        }
      } else ok = false;
    }
    const whole = JSON.stringify(a.map((c) => idKey(c.lemma, c.pos))) === JSON.stringify(bIds);
    if (JSON.stringify(a.map((c) => lemmaKey(c.lemma))) === JSON.stringify(bKeys)) wordsSame++;
    if (!ok || !whole) dis.push([at(w), w.w, A.get(at(w))!.comps, B.get(at(w))!.comps]);
  }
  const res = {
    components: comps,
    lemmaAgree: same,
    lemmaShare: +(same / comps).toFixed(4),
    lemmaBar: bar.agreement.min,
    rootsCompared: rootN,
    rootAgree: rootSame,
    rootShare: +(rootSame / rootN).toFixed(4),
    rootBar: bar.agreement.roots.min,
    strictIdKeyAgree: strict,
    strictIdKeyShare: +(strict / comps).toFixed(4),
    words: all.length,
    wholeWordSame: wordsSame,
    wholeWordShare: +(wordsSame / all.length).toFixed(4),
    sentToRuler: dis.length,
    passed: same / comps >= bar.agreement.min && rootSame / rootN >= bar.agreement.roots.min,
  };
  write(W("rounds", "c-compare", "agreement.json"), JSON.stringify(res, null, 1) + "\n");
  write(W("rounds", "c-compare", "disagreements.tsv"), tsv(["at", "word", "pass_a", "pass_b"], dis));
  console.log(res);
}

/** The ruler's packets: each disagreement with its verse (Arabic), two groups (packets 1-2, 3-4). */
function rulePackets() {
  const dis = rows(W("rounds", "c-compare", "disagreements.tsv"));
  const groups = new Map<number, Record<string, string>[]>();
  for (const d of dis) {
    const g = Math.ceil(packetOf(Number(d.at.split(":")[0])) / 2);
    groups.set(g, [...(groups.get(g) ?? []), d]);
  }
  for (const [g, list] of groups) {
    const lines = [`# Rulings packet ${g}: ${list.length} words. For each: the verse, then place<TAB>word<TAB>pass A<TAB>pass B.`, ""];
    let lastV = "";
    for (const d of list) {
      const v = verseOf(d.at);
      if (v !== lastV) lines.push("", `## ${v}  ${verseText.get(v)}`), (lastV = v);
      lines.push(`${d.at}\t${d.word}\tA: ${d.pass_a}\tB: ${d.pass_b}`);
    }
    write(W("rounds", "d-rulings", `packet-${g}.txt`), lines.join("\n") + "\n");
    console.log(`d-rulings/packet-${g}.txt: ${list.length}`);
  }
}

/* ---------------------------------------------------------------- the final tags, layered */

type Final = { at: string; word: string; comps: Comp[]; src: string };
function joins(): Map<string, Comp> {
  const out = new Map<string, Comp>();
  for (const r of roundRows("e-glosses", "joins")) {
    const [lemma, root, pos] = r.to.split("~");
    out.set(r.from.normalize("NFC"), { lemma, root, pos });
  }
  return out;
}
/** The layered tags, then each lemma's most common root and part of speech at every place (METHOD-CHANGES 1c). */
function finalTags(): Final[] {
  const raw = rawTags();
  const tally = new Map<string, Map<string, number>>();
  for (const f of raw)
    for (const c of f.comps) {
      const k = idKey(c.lemma, c.pos === "P" ? "PRON" : c.pos);
      const t = tally.get(k) ?? new Map<string, number>();
      t.set(`${c.root}~${c.pos}`, (t.get(`${c.root}~${c.pos}`) ?? 0) + 1);
      tally.set(k, t);
    }
  const best = new Map([...tally].map(([k, t]) => [k, [...t].sort((x, y) => y[1] - x[1])[0][0].split("~")]));
  return raw.map((f) => ({
    ...f,
    comps: f.comps.map((c) => {
      const [root, pos] = best.get(idKey(c.lemma, c.pos === "P" ? "PRON" : c.pos))!;
      return { ...c, root, pos };
    }),
  }));
}
function rawTags(): Final[] {
  const A = readPass("a-pass-a", true);
  const ruled = new Map(roundRows("d-rulings", "rulings").map((r) => [r.at, r]));
  const fixed = new Map(roundRows("h-check-rulings", "applied").filter((r) => r.components).map((r) => [r.at, r]));
  const J = joins();
  return all.map((w) => {
    const a = at(w);
    const src = fixed.has(a) ? "check" : ruled.has(a) ? "ruling" : "agreed";
    const raw = fixed.get(a)?.components ?? ruled.get(a)?.components ?? A.get(a)!.comps;
    const comps = parseComps(raw).map((c) => J.get(`${c.lemma}~${c.root}~${c.pos}`.normalize("NFC")) ?? c);
    return { at: a, word: w.w, comps, src };
  });
}
/** Lemmas in first-appearance order: idKey -> {id, lemma, root, pos, count}. Spelling, root and pos: the most common. */
type Lemma = { id: string; key: string; lemma: string; root: string; pos: string; count: number; first: string };
function lemmas(fin: Final[]): Map<string, Lemma> {
  const tally = new Map<string, { first: string; count: number; forms: Map<string, number> }>();
  for (const f of fin)
    for (const c of f.comps) {
      const k = idKey(c.lemma, c.pos);
      const t = tally.get(k) ?? { first: f.at, count: 0, forms: new Map() };
      t.count++;
      const form = `${c.lemma.normalize("NFC")}~${c.root}~${c.pos}`;
      t.forms.set(form, (t.forms.get(form) ?? 0) + 1);
      tally.set(k, t);
    }
  const out = new Map<string, Lemma>();
  let n = 0;
  for (const [k, t] of tally) {
    const best = [...t.forms].sort((x, y) => y[1] - x[1])[0][0].split("~");
    out.set(k, { id: `VA-ARA${String(++n).padStart(4, "0")}`, key: k, lemma: best[0], root: best[1], pos: best[2], count: t.count, first: t.first });
  }
  return out;
}
function glosses(): Map<string, string> {
  const g = new Map(roundRows("e-glosses", "glosses").map((r) => [idKey(r.lemma, r.pos), r.gloss]));
  for (const r of [...roundRows("h-check-rulings", "gloss-fixes"), ...roundRows("m-wording", "gloss-fixes")]) g.set(idKey(r.lemma, r.pos), r.gloss);
  return g;
}
/** Per-place meanings: "at#k" (k = component index) -> {lemma key, here}. A here whose lemma changed since is not used. */
function heres(): Map<string, { key: string; here: string }> {
  const out = new Map<string, { key: string; here: string }>();
  for (const r of [...roundRows("f-here", "here-ruled"), ...roundRows("h-check-rulings", "here-fixes"), ...roundRows("k-split-senses", "here-ruled"), ...roundRows("m-wording", "here-fixes")]) out.set(`${r.at}#${r.k}`, { key: idKey(r.lemma, r.pos), here: r.here });
  return out;
}
/** A short meaning that joins senses ("; " or ", "), and the places that need a per-place meaning: those, and every
 * pronoun (METHOD-CHANGES 2, rounds/k-split-senses/ROUND.md). */
const multi = (g: string | undefined) => !!g && /; |, /.test(g);
const needsHere = (g: string | undefined, pos: string) => multi(g) || pos === "PRON";

function finalize() {
  const fin = finalTags();
  const L = lemmas(fin);
  const G = glosses();
  const H = heres();
  const tagRows = fin.map((f) => [f.at, f.word, f.comps.map((c) => `${fmt([c])}=${L.get(idKey(c.lemma, c.pos))!.id}`).join("|"), f.src]);
  write(W("current", "juz-amma.tsv"), tsv(["at", "word", "components", "note"], tagRows));
  const raw = rawTags();
  const variants: string[][] = [];
  fin.forEach((f, i) => f.comps.forEach((c, k) => {
    const r = raw[i].comps[k];
    if (r.root !== c.root || r.pos !== c.pos) variants.push([f.at, String(k), c.lemma, `${r.root}~${r.pos}`, `${c.root}~${c.pos}`]);
  }));
  write(W("current", "variants.tsv"), tsv(["at", "k", "lemma", "tagged", "now"], variants));
  write(
    W("current", "lexicon.tsv"),
    tsv(
      ["id", "lemma", "root", "pos", "count", "first", "translit", "gloss"],
      [...L.values()].map((l) => [l.id, l.lemma, l.root, l.pos, l.count, l.first, translit(l.lemma), G.get(l.key) ?? ""]),
    ),
  );
  const hereRows: (string | number)[][] = [];
  const gaps: (string | number)[][] = [];
  for (const f of fin)
    f.comps.forEach((c, k) => {
      const key = idKey(c.lemma, c.pos);
      const h = H.get(`${f.at}#${k}`);
      if (!needsHere(G.get(key), c.pos)) return;
      if (h && h.key === key && h.here) hereRows.push([f.at, k, L.get(key)!.id, c.lemma, h.here]);
      else gaps.push([f.at, k, c.lemma, c.pos, G.get(key) ?? ""]);
    });
  write(W("current", "here.tsv"), tsv(["at", "k", "id", "lemma", "here"], hereRows));
  write(W("current", "here-gaps.tsv"), tsv(["at", "k", "lemma", "pos", "gloss"], gaps));
  const noGloss = [...L.values()].filter((l) => !G.get(l.key)).length;
  console.log(`finalize: ${fin.length} words (${fin.filter((f) => f.src !== "agreed").length} ruled or fixed), ${L.size} lemmas, ${noGloss} without a meaning, ${hereRows.length} here meanings, ${gaps.length} places still needing one`);
}

/* ---------------------------------------------------------------- meanings */

/** The meanings packet: every lemma with root, pos, count and up to two places (verse Arabic), plus look-alikes. */
function glossPacket() {
  const fin = finalTags();
  const L = lemmas(fin);
  const places = new Map<string, string[]>();
  for (const f of fin)
    for (const c of f.comps) {
      const k = idKey(c.lemma, c.pos);
      const p = places.get(k) ?? [];
      if (p.length < 2 && !p.includes(f.at)) p.push(f.at);
      places.set(k, p);
    }
  const lines = ["# Meanings packet: every lemma. lemma~root~pos<TAB>count, then up to two places (word | verse)", ""];
  for (const l of L.values()) {
    lines.push(`${l.lemma}~${l.root}~${l.pos}\t${l.count}`);
    for (const p of places.get(l.key)!) lines.push(`    ${p} ${byAt.get(p)!.w} | ${verseText.get(verseOf(p))}`);
  }
  // look-alikes: same lemmaKey and root, different idKey (the same word written two ways, or two words)
  const bySkel = new Map<string, Lemma[]>();
  for (const l of L.values()) {
    const k = `${lemmaKey(l.lemma)}|${rootKey(l.root)}`;
    bySkel.set(k, [...(bySkel.get(k) ?? []), l]);
  }
  const look = [...bySkel.values()].filter((g) => g.length > 1);
  lines.push("", `# Look-alikes (${look.length} groups): same letters and root, different vowels or part of speech. Join only if they are the same dictionary word.`);
  for (const g of look) lines.push(g.map((l) => `${l.lemma}~${l.root}~${l.pos} (${l.count})`).join("   /   "));
  write(W("rounds", "e-glosses", "packet.txt"), lines.join("\n") + "\n");
  console.log(`e-glosses/packet.txt: ${L.size} lemmas, ${look.length} look-alike groups`);
}

/** Per-place packets: every place of a lemma whose meaning has several senses, with the verse and Pickthall. */
function herePackets() {
  const fin = finalTags();
  const G = glosses();
  const H = heres();
  const lines: string[][] = [[], [], [], []];
  let n = 0;
  const lastV: string[] = ["", "", "", ""];
  for (const f of fin)
    f.comps.forEach((c, k) => {
      const key = idKey(c.lemma, c.pos);
      const g = G.get(key);
      if (!needsHere(g, c.pos)) return;
      const h = H.get(`${f.at}#${k}`);
      if (h && h.key === key) return;
      const p = packetOf(Number(f.at.split(":")[0])) - 1;
      const v = verseOf(f.at);
      if (v !== lastV[p]) lines[p].push("", `## ${v}  ${verseText.get(v)}`, `   Pickthall: ${pickthall.get(v) ?? "(gap)"}`), (lastV[p] = v);
      lines[p].push(`${f.at}\t${k}\t${f.word}\t${c.lemma}~${c.root}~${c.pos}\t${g}`);
      n++;
    });
  const tag = process.argv[3] ?? "";
  const dir = process.argv[4] ?? "f-here";
  lines.forEach((ls, i) => ls.length && write(W("rounds", dir, `packet${tag}-${i + 1}.txt`), [`# Per-place packet ${i + 1}: place<TAB>component index<TAB>word<TAB>lemma~root~pos<TAB>its meaning (senses split by "; ")`, ...ls].join("\n") + "\n"));
  console.log(`f-here: ${n} places in ${lines.filter((l) => l.length).length} packets`);
}

/* ---------------------------------------------------------------- the full check, with plants */

type Shown = { lemma: string; root: string; pos: string; meaning: string };
function shownTags(): Map<string, Shown[]> {
  const fin = finalTags();
  const G = glosses();
  const H = heres();
  const out = new Map<string, Shown[]>();
  for (const f of fin)
    out.set(
      f.at,
      f.comps.map((c, k) => {
        const key = idKey(c.lemma, c.pos);
        const h = H.get(`${f.at}#${k}`);
        return { lemma: c.lemma, root: c.root, pos: c.pos, meaning: h && h.key === key && needsHere(G.get(key), c.pos) ? h.here : (G.get(key) ?? "") };
      }),
    );
  return out;
}
const content = (c: Shown) => c.pos === "N" || c.pos === "V";
function checkPackets() {
  const key = JSON.parse(readFileSync(KEY, "utf8")) as { plants: { n: number; at: string; kind: string }[] };
  const shown = shownTags();
  const order = all.map(at);
  const realised: Record<string, unknown>[] = [];
  const planted = new Map(shown);
  for (const p of key.plants) {
    let kind = p.kind;
    const cs = shown.get(p.at)!.map((c) => ({ ...c }));
    const w = byAt.get(p.at)!;
    if (kind === "drop" && cs.length < 2) kind = "lemma";
    const ci = Math.max(0, cs.findIndex(content));
    const idx = order.indexOf(p.at);
    let detail = "";
    if (kind === "drop") detail = `dropped ${JSON.stringify(cs.pop())}`;
    else if (kind === "root") {
      const i = Math.max(0, cs.findIndex((c) => c.root !== "-"));
      // the nearest other component (outward from this word) with a root that differs
      let got = "";
      for (let d = 1; d < order.length && !got; d++)
        for (const j of [idx + d, idx - d]) {
          const o = order[j] && shown.get(order[j])!.find((c) => c.root !== "-" && rootKey(c.root) !== rootKey(cs[i].root));
          if (o && !got) got = o.root;
        }
      detail = `root ${cs[i].lemma}: ${cs[i].root} -> ${got}`;
      cs[i].root = got;
    } else if (kind === "lemma") {
      const v = verseOf(p.at);
      const cands = [...order.slice(idx + 1).filter((a) => verseOf(a) === v), ...order.slice(0, idx).filter((a) => verseOf(a) === v).reverse(), ...order.slice(idx + 1)];
      let got: Shown | undefined;
      for (const a of cands) {
        got = shown.get(a)!.find((c) => content(c) && idKey(c.lemma, c.pos) !== idKey(cs[ci].lemma, cs[ci].pos));
        if (got) break;
      }
      detail = `${cs[ci].lemma} -> ${got!.lemma}`;
      cs[ci] = { ...got! };
    } else if (kind === "meaning") {
      let got = "";
      for (let d = 7; d < order.length + 7 && !got; d++) {
        const o = shown.get(order[(idx + d) % order.length])!.find((c) => c.meaning && c.meaning !== cs[ci].meaning && idKey(c.lemma, c.pos) !== idKey(cs[ci].lemma, cs[ci].pos));
        if (o) got = o.meaning;
      }
      detail = `${cs[ci].lemma}: meaning "${cs[ci].meaning}" -> "${got}"`;
      cs[ci].meaning = got;
    }
    planted.set(p.at, cs);
    realised.push({ n: p.n, at: p.at, word: w.w, kind, detail });
  }
  // the realised plants stay outside the repo until scoring (the checkers may read the workbench)
  writeFileSync(path.join(KEY_DIR, "realised.json"), JSON.stringify(realised, null, 1) + "\n");
  PACKETS.forEach(([a, z], k) => {
    const lines = [`# Check packet ${k + 1}: surahs ${a}-${z}. Each verse, then each word: place<TAB>word<TAB>components (lemma ~ root ~ pos ~ meaning shown here), split by " | "`];
    for (let s = a; s <= z; s++)
      for (const vv of verses(s)) {
        lines.push("", `## ${s}:${vv.v}  ${vv.t}`);
        for (const w of words(s, vv)) lines.push(`${at(w)}\t${w.w}\t${planted.get(at(w))!.map((c) => `${c.lemma} ~ ${c.root} ~ ${c.pos} ~ ${c.meaning}`).join(" | ")}`);
      }
    write(W("rounds", "g-check", `packet-${k + 1}.txt`), lines.join("\n") + "\n");
  });
  console.log(`g-check: ${PACKETS.length} packets, ${realised.length} plants realised (kept outside the repo until scoring)`);
}

/** Score the plants against the checkers' findings (g-check/findings-N.tsv: at, problem, suggestion). */
function score() {
  const key = JSON.parse(readFileSync(KEY, "utf8")) as { plants: { n: number; at: string; kind: string }[] };
  const found = new Map<string, Record<string, string>[]>();
  for (const r of roundRows("g-check", "findings")) found.set(r.at, [...(found.get(r.at) ?? []), r]);
  const caught = key.plants.filter((p) => found.has(p.at));
  const plantAts = new Set(key.plants.map((p) => p.at));
  const real = [...found.entries()].filter(([a]) => !plantAts.has(a)).flatMap(([, rs]) => rs);
  const res = { plants: key.plants.length, caught: caught.length, missed: key.plants.filter((p) => !found.has(p.at)).map((p) => `${p.at} ${p.kind}`), minCaught: bar.plants.minCaught, passed: caught.length >= bar.plants.minCaught, realFindings: real.length };
  write(W("rounds", "g-check", "score.json"), JSON.stringify(res, null, 1) + "\n");
  const shown = shownTags();
  write(W("rounds", "h-check-rulings", "candidates.tsv"), tsv(["at", "word", "shown", "problem", "suggestion"], real.map((r) => [r.at, byAt.get(r.at)?.w ?? "", fmtShown(shown, r.at), r.problem ?? "", r.suggestion ?? ""])));
  // publish the key and the realised plants now that the check is scored
  write(W("plants", "key.json"), readFileSync(KEY, "utf8"));
  write(W("plants", "realised.json"), readFileSync(path.join(KEY_DIR, "realised.json"), "utf8"));
  console.log(res);
}
const fmtShown = (shown: Map<string, Shown[]>, a: string) => shown.get(a)!.map((c) => `${c.lemma} ~ ${c.root} ~ ${c.pos} ~ ${c.meaning}`).join(" | ");

/** Turn h-check-rulings/rulings.tsv's yes rulings into applied.tsv (tags), gloss-fixes.tsv and here-fixes.tsv. */
function applyCheck() {
  const rs = rows(W("rounds", "h-check-rulings", "rulings.tsv")).filter((r) => r.ruling === "yes");
  const tags = rs.filter((r) => r.fix_kind === "tags" && r.components);
  for (const r of tags) for (const c of parseComps(r.components)) if (!lemmaKey(c.lemma) || !["N", "V", "P", "PRON", "NAME"].includes(c.pos)) throw new Error(`${r.at}: bad ${r.components}`);
  write(W("rounds", "h-check-rulings", "applied.tsv"), tsv(["at", "components", "reason"], tags.map((r) => [r.at, r.components, r.reason])));
  write(W("rounds", "h-check-rulings", "gloss-fixes.tsv"), tsv(["lemma", "pos", "gloss", "reason"], rs.filter((r) => r.fix_kind === "gloss").map((r) => [r.lemma, r.pos, r.gloss, r.reason])));
  write(W("rounds", "h-check-rulings", "here-fixes.tsv"), tsv(["at", "k", "lemma", "pos", "here", "reason"], rs.filter((r) => r.fix_kind === "here").map((r) => [r.at, r.k, r.lemma, r.pos, r.here, r.reason])));
  console.log(`apply-check: ${tags.length} tag fixes, ${rs.filter((r) => r.fix_kind === "gloss").length} meaning fixes, ${rs.filter((r) => r.fix_kind === "here").length} here fixes, ${rs.filter((r) => !["tags", "gloss", "here"].includes(r.fix_kind)).length} yes rulings without a usable fix`);
}

/* ---------------------------------------------------------------- the samples */

function laneDraw() {
  const shown = shownTags();
  const f = W("rounds", "i-lane-sample", "draw.json");
  if (existsSync(f)) throw new Error("already drawn");
  const pool = all.map(at).filter((a) => shown.get(a)!.some(content));
  const picks = draw(pool, bar.laneSample.size, bar.laneSample.seed);
  const r = rng(`${bar.laneSample.seed}/component`);
  const items = picks.map((a, n) => {
    const cs = shown.get(a)!.map((c, k) => ({ ...c, k })).filter(content);
    const c = cs[Math.floor(r() * cs.length)];
    return { n: n + 1, at: a, word: byAt.get(a)!.w, k: c.k, lemma: c.lemma, root: c.root, pos: c.pos, meaning: c.meaning };
  });
  write(f, JSON.stringify({ seed: bar.laneSample.seed, drawnAt: new Date().toISOString(), items }, null, 1) + "\n");
  write(W("rounds", "i-lane-sample", "items.tsv"), tsv(["n", "at", "word", "component", "lemma", "root", "pos", "meaning_here", "verse"], items.map((i) => [i.n, i.at, i.word, i.k, i.lemma, i.root, i.pos, i.meaning, verseText.get(verseOf(i.at))!])));
  console.log(`i-lane-sample: ${items.length} items drawn`);
}
function placeDraw() {
  const shown = shownTags();
  const f = W("rounds", "j-place-sample", "draw.json");
  if (existsSync(f)) throw new Error("already drawn");
  const lane = new Set((JSON.parse(readFileSync(W("rounds", "i-lane-sample", "draw.json"), "utf8")).items as { at: string }[]).map((i) => i.at));
  const pool = all.map(at).filter((a) => !lane.has(a));
  const picks = draw(pool, bar.placeSample.size, bar.placeSample.seed);
  const r = rng(`${bar.placeSample.seed}/component`);
  const items = picks.map((a, n) => {
    const cs = shown.get(a)!;
    const k = Math.floor(r() * cs.length);
    return { n: n + 1, at: a, word: byAt.get(a)!.w, k, ...cs[k] };
  });
  write(f, JSON.stringify({ seed: bar.placeSample.seed, drawnAt: new Date().toISOString(), items }, null, 1) + "\n");
  write(
    W("rounds", "j-place-sample", "items.tsv"),
    tsv(["n", "at", "word", "component", "all_components", "lemma", "root", "pos", "meaning_here", "verse", "pickthall"], items.map((i) => [i.n, i.at, i.word, i.k, fmtShown(shown, i.at), i.lemma, i.root, i.pos, i.meaning, verseText.get(verseOf(i.at))!, pickthall.get(verseOf(i.at)) ?? "(gap)"])),
  );
  console.log(`j-place-sample: ${items.length} items drawn`);
}

/** Round l (rounds/k-split-senses/ROUND.md): a fresh strict per-place sample of 30 never-drawn places, new seed; and the
 * three places fixed after the first samples as extra items E1-E3, not counted. */
const SEED2 = "quran-juz-amma-places-2-2026-12-31";
function placeDraw2() {
  const shown = shownTags();
  const f = W("rounds", "l-place-sample-2", "draw.json");
  if (existsSync(f)) throw new Error("already drawn");
  if (!readFileSync(W("rounds", "k-split-senses", "ROUND.md"), "utf8").includes(SEED2)) throw new Error("the seed is not the one frozen in ROUND.md");
  const before = new Set(
    ["i-lane-sample", "j-place-sample"].flatMap((r) => (JSON.parse(readFileSync(W("rounds", r, "draw.json"), "utf8")).items as { at: string }[]).map((i) => i.at)),
  );
  const pool = all.map(at).filter((a) => !before.has(a));
  const picks = draw(pool, bar.placeSample.size, SEED2);
  const r = rng(`${SEED2}/component`);
  const items = picks.map((a, n) => {
    const cs = shown.get(a)!;
    const k = Math.floor(r() * cs.length);
    return { n: String(n + 1), at: a, word: byAt.get(a)!.w, k, ...cs[k] };
  });
  const extras = (
    [
      ["E1", "79:12:1", 0],
      ["E2", "84:20:2", 0],
      ["E3", "95:4:5", 0],
    ] as const
  ).map(([n, a, k]) => ({ n, at: a, word: byAt.get(a)!.w, k, ...shown.get(a)![k] }));
  write(f, JSON.stringify({ seed: SEED2, drawnAt: new Date().toISOString(), excluded: before.size, items, extras }, null, 1) + "\n");
  write(
    W("rounds", "l-place-sample-2", "items.tsv"),
    tsv(["n", "at", "word", "component", "all_components", "lemma", "root", "pos", "meaning_here", "verse", "pickthall"], [...items, ...extras].map((i) => [i.n, i.at, i.word, i.k, fmtShown(shown, i.at), i.lemma, i.root, i.pos, i.meaning, verseText.get(verseOf(i.at))!, pickthall.get(verseOf(i.at)) ?? "(gap)"])),
  );
  console.log(`l-place-sample-2: ${items.length} items + ${extras.length} extra, drawn from ${pool.length} never-drawn words`);
}

/** Round n (rounds/n-place-sample-3/ROUND.md): after the review's wording fixes, a fresh strict sample of 30 never-drawn
 * places, 20 of them content words (pos N or V: component drawn among the word's content components) and 10 from any
 * word (any component), so at most 10 are pronouns or particles. */
const SEED3 = "quran-juz-amma-places-3-2026-12-31";
function placeDraw3() {
  const shown = shownTags();
  const f = W("rounds", "n-place-sample-3", "draw.json");
  if (existsSync(f)) throw new Error("already drawn");
  if (!readFileSync(W("rounds", "n-place-sample-3", "ROUND.md"), "utf8").includes(SEED3)) throw new Error("the seed is not the one frozen in ROUND.md");
  const before = new Set(
    ["i-lane-sample", "j-place-sample", "l-place-sample-2"].flatMap((r) => (JSON.parse(readFileSync(W("rounds", r, "draw.json"), "utf8")).items as { at: string }[]).map((i) => i.at)),
  );
  const pool = all.map(at).filter((a) => !before.has(a));
  const contentPool = pool.filter((a) => shown.get(a)!.some(content));
  const picksC = draw(contentPool, 20, `${SEED3}/content`);
  const rest = pool.filter((a) => !picksC.includes(a));
  const picksA = draw(rest, 10, `${SEED3}/any`);
  const r = rng(`${SEED3}/component`);
  const items = [
    ...picksC.map((a) => {
      const cs = shown.get(a)!.map((c, k) => ({ ...c, k })).filter(content);
      return { at: a, ...cs[Math.floor(r() * cs.length)], kind: "content" };
    }),
    ...picksA.map((a) => {
      const cs = shown.get(a)!.map((c, k) => ({ ...c, k }));
      return { at: a, ...cs[Math.floor(r() * cs.length)], kind: "any" };
    }),
  ].map((x, n) => ({ n: String(n + 1), word: byAt.get(x.at)!.w, ...x }));
  write(f, JSON.stringify({ seed: SEED3, drawnAt: new Date().toISOString(), excluded: before.size, items }, null, 1) + "\n");
  write(
    W("rounds", "n-place-sample-3", "items.tsv"),
    tsv(["n", "at", "word", "component", "all_components", "lemma", "root", "pos", "meaning_here", "verse", "pickthall"], items.map((i) => [i.n, i.at, i.word, i.k, fmtShown(shown, i.at), i.lemma, i.root, i.pos, i.meaning, verseText.get(verseOf(i.at))!, pickthall.get(verseOf(i.at)) ?? "(gap)"])),
  );
  const fn = items.filter((i) => !content(i)).length;
  console.log(`n-place-sample-3: ${items.length} items (${items.length - fn} content, ${fn} pronoun/particle/name), drawn from ${pool.length} never-drawn words`);
}

/* ---------------------------------------------------------------- the site's data */

/** Tanzil's copyright block, word for word, from data/raw/tanzil/quran-uthmani.txt (the file the Arabic was imported from). */
export function tanzilNotice(): string {
  const raw = readFileSync(rel("data", "raw", "tanzil", "quran-uthmani.txt"), "utf8").replace(/\r/g, "").split("\n");
  const a = raw.findIndex((l) => /^#\s+Tanzil Quran Text/.test(l));
  const z = raw.findIndex((l, i) => i > a && /updates\//.test(l));
  if (a < 0 || z < 0) throw new Error("Tanzil's notice not found");
  return raw
    .slice(a, z + 1)
    .map((l) => l.replace(/^#  ?/, "").replace(/^#$/, "").trimEnd())
    .join("\n");
}

/** data/strongs/tanzil/quran.json (tags), quran.here.json (per-place meanings), data/lexicon/arabic-va.json (entries). */
function build() {
  const fin = finalTags();
  const L = lemmas(fin);
  const G = glosses();
  const H = heres();
  const tags: Record<string, string[][]> = {};
  const here: Record<string, Record<string, Record<string, string>>> = {};
  for (const f of fin) {
    const v = verseOf(f.at);
    const list = (tags[v] ??= []);
    const ids = f.comps.map((c) => L.get(idKey(c.lemma, c.pos))!.id);
    const t = list.length;
    list.push([f.word, ...ids]);
    f.comps.forEach((c, k) => {
      const key = idKey(c.lemma, c.pos);
      const h = H.get(`${f.at}#${k}`);
      if (h && h.key === key && needsHere(G.get(key), c.pos)) ((here[v] ??= {})[String(t)] ??= {})[ids[k]] = h.here;
    });
  }
  const lex: Record<string, Record<string, unknown>> = {};
  for (const l of L.values()) lex[l.id] = { lemma: l.lemma, translit: translit(l.lemma), ...(l.root === "-" ? {} : { root: l.root }), gloss: G.get(l.key) ?? "", src: "VA", count: l.count };
  // Tanzil's own notice travels with the file, as its terms ask ("shall be reproduced appropriately in all files derived
  // from or containing substantial portion of this text"): the block from the copy we imported, word for word
  write(rel("data", "strongs", "tanzil", "quran.json"), JSON.stringify({ notice: tanzilNotice(), ...tags }) + "\n");
  write(rel("data", "strongs", "tanzil", "quran.here.json"), JSON.stringify(here) + "\n");
  write(rel("data", "lexicon", "arabic-va.json"), JSON.stringify(lex) + "\n");
  console.log(`build: ${Object.keys(tags).length} verses, ${L.size} entries, ${Object.values(here).reduce((n, v) => n + Object.values(v).reduce((m, x) => m + Object.keys(x).length, 0), 0)} here meanings`);
}

/** RESULTS.json from the rounds' own outputs, against passbar.json. readyToShip only if every line passed. */
function results() {
  const J = (f: string) => JSON.parse(readFileSync(W(f), "utf8"));
  const agree = J("rounds/c-compare/agreement.json");
  const plants = J("rounds/g-check/score.json");
  const done = (f: string) => {
    const l = readFileSync(W(f), "utf8").split("\n").find((x) => x.startsWith("#DONE")) ?? "";
    return Object.fromEntries([...l.matchAll(/(\w+)=(\d+)/g)].map((m) => [m[1], Number(m[2])]));
  };
  const lane = done("rounds/i-lane-sample/results.tsv");
  const place = done("rounds/j-place-sample/results.tsv");
  const fin = finalTags();
  const covered = fin.filter((f) => f.comps.length).length;
  const laneWrong = (lane.wrong ?? 0) + (lane.not_found ?? 0);
  const lines = {
    coverage: { words: all.length, withId: covered, skipped: all.length - covered, passed: covered === all.length },
    agreement: { lemmaShare: agree.lemmaShare, min: bar.agreement.min, rootShare: agree.rootShare, rootMin: bar.agreement.roots.min, strictIdKeyShare: agree.strictIdKeyShare, passed: agree.passed },
    plants: { caught: plants.caught, of: plants.plants, min: bar.plants.minCaught, missed: plants.missed, passed: plants.passed },
    laneSample: { ok: lane.ok, wrong: lane.wrong, notFound: lane.not_found, maxWrong: bar.laneSample.maxWrong, passed: lane.ok + laneWrong === bar.laneSample.size && laneWrong <= bar.laneSample.maxWrong },
    placeSample: { ok: place.ok, wrong: place.wrong, maxWrong: bar.placeSample.maxWrong, passed: place.ok + place.wrong === bar.placeSample.size && place.wrong <= bar.placeSample.maxWrong },
    // round n (rounds/n-place-sample-3/ROUND.md): after the review's wording fixes, 20 content words checked on Lane
    placeSample3: (() => {
      const f = "rounds/n-place-sample-3/results.tsv";
      if (!existsSync(W(f))) return { ok: 0, wrong: 0, maxWrong: bar.placeSample.maxWrong, passed: false, note: "not read yet" };
      const p3 = done(f);
      return { ok: p3.ok, wrong: p3.wrong, maxWrong: bar.placeSample.maxWrong, seed: SEED3, passed: p3.ok + p3.wrong === bar.placeSample.size && p3.wrong <= bar.placeSample.maxWrong };
    })(),
    // round l (rounds/k-split-senses/ROUND.md): a fresh sample after every joined meaning and pronoun got per-place meanings
    placeSample2: (() => {
      const f = "rounds/l-place-sample-2/results.tsv";
      if (!existsSync(W(f))) return { ok: 0, wrong: 0, maxWrong: bar.placeSample.maxWrong, passed: false, note: "not read yet" };
      const p2 = done(f);
      return { ok: p2.ok, wrong: p2.wrong, maxWrong: bar.placeSample.maxWrong, seed: SEED2, passed: p2.ok + p2.wrong === bar.placeSample.size && p2.wrong <= bar.placeSample.maxWrong };
    })(),
  };
  const passed = Object.values(lines).every((l) => l.passed);
  const out = { scope: bar.scope, date: new Date().toISOString().slice(0, 10), lines, lemmas: lemmas(fin).size, passed, readyToShip: passed, note: passed ? "every line of the frozen bar passed; wired behind the numbers switch, labelled beta" : "a line of the frozen bar failed: not wired" };
  write(W("RESULTS.json"), JSON.stringify(out, null, 1) + "\n");
  console.log(JSON.stringify(out, null, 1));
}

const steps: Record<string, () => void> = { results, info, step0, freeze, packets, compare, "rule-packets": rulePackets, finalize, "gloss-packet": glossPacket, "here-packets": herePackets, "check-packets": checkPackets, score, "apply-check": applyCheck, "lane-draw": laneDraw, "place-draw": placeDraw, "place-draw-2": placeDraw2, "place-draw-3": placeDraw3, build };
if (!steps[step]) {
  console.error(`unknown step ${step}; one of ${Object.keys(steps).join(", ")}`);
  process.exit(1);
}
steps[step]();
