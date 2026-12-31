/**
 * Word numbers for the Dhammapada's Pali (catalog version `pli`): every step of workbench/dhammapada-word-numbers/ that
 * a script does.
 *   npx tsx scripts/pali-numbers/run.mts <step>
 * Steps, in order: info | step0 | freeze | packets | compare | rule-packets | finalize (after each round from d on) |
 * gloss-packets | here-packets | check-packets | score | apply-check | homographs | apply-homographs | sample1-draw |
 * sample2-draw | build | results
 * Record and rules: workbench/dhammapada-word-numbers/FORMAT.md and passbar.json.
 *
 * The final tags are layered: a word's components are the check fixes' (h), else the rulings' (d), else pass A's (the
 * two passes agreed); lemma joins (e, then i) are applied to them; each lemma's most common part of speech is used at
 * every place; meanings come from e (and h's, i's fixes), per-place meanings from f (and h's, i's).
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { allWords, at, CHAPTERS, draw, idKey, shownLemma, lemmaKey, looseKey, parseComps, POS, readTags, rel, rng, sha256, textHash, verses, WB, words, type Comp, type TagRow } from "./lib.mjs";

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
const KEY_DIR = path.join(os.homedir(), ".pali-word-plants", "dhammapada");
const KEY = path.join(KEY_DIR, "key.json");
const all = allWords();
const order = all.map(at);
const byAt = new Map(all.map((w) => [at(w), w]));
const verseText = new Map<string, string>();
for (const c of CHAPTERS) for (const vv of verses(c)) verseText.set(`${c}:${vv.v}`, vv.t);
const verseOf = (a: string) => a.split(":").slice(0, 2).join(":");
const chOf = (a: string) => Number(a.split(":")[0]);
const fmt = (cs: Comp[]) => cs.map((c) => `${c.lemma}~${c.pos}`).join("|");

/** The chapters in each tagging and checking packet (about 600-850 words each). */
const PACKETS: [number, number][] = [
  [1, 4],
  [5, 8],
  [9, 12],
  [13, 16],
  [17, 19],
  [20, 23],
  [24, 25],
  [26, 26],
];
const packetOf = (c: number) => PACKETS.findIndex(([a, z]) => c >= a && c <= z) + 1;

function info() {
  console.log(`text ${textHash()}`);
  console.log(`words ${all.length}, verses ${verseText.size}`);
  for (const [a, z] of PACKETS) console.log(`packet ${a}-${z}: ${all.filter((w) => w.c >= a && w.c <= z).length} words`);
}

/** Step 0: the words join back to the verses (only punctuation left out), and what was left out. */
function step0() {
  let bad = 0;
  const leftOut: Record<string, number> = {};
  for (const c of CHAPTERS)
    for (const vv of verses(c)) {
      const ws = words(c, vv);
      // every word is found in order in the verse, and what lies between them is spaces and punctuation only
      let pos = 0;
      for (const w of ws) {
        const i = vv.t.indexOf(w.w, pos);
        if (i < 0) bad++;
        else {
          const gap = vv.t.slice(pos, i);
          if (/[\p{L}\p{M}]/u.test(gap)) bad++;
          for (const ch of gap.replace(/ /g, "")) leftOut[ch] = (leftOut[ch] ?? 0) + 1;
          pos = i + w.w.length;
        }
      }
      for (const ch of vv.t.slice(pos).replace(/ /g, "")) leftOut[ch] = (leftOut[ch] ?? 0) + 1;
    }
  const titles = all.filter((w) => /vatthu$/i.test(w.w)).length;
  const out = { textSha256: textHash(), chapters: "1-26", verses: verseText.size, words: all.length, wordsThatDoNotJoinBack: bad, punctuationLeftOut: leftOut, storyTitleWords: titles };
  write(W("step0", "text.json"), JSON.stringify(out, null, 1) + "\n");
  console.log(out);
}

/** Freeze: draw the 20 plant places and kinds, key OUTSIDE the repo, its hash in plants/key.sha256, then freeze.sha256. */
function freeze() {
  if (existsSync(W("freeze.sha256"))) throw new Error("already frozen");
  if (!existsSync(KEY)) {
    const kinds: string[] = [];
    for (const [k, n] of Object.entries(bar.plants.kinds as Record<string, number>)) for (let i = 0; i < n; i++) kinds.push(k);
    const places = draw(order, kinds.length, bar.plants.seed);
    const kindOrder = draw(kinds, kinds.length, `${bar.plants.seed}/kinds`);
    const key = {
      about: "Dhammapada (Pali) word numbers: where the planted errors go (chapter:verse:word from 0) and their kind. Realised on the final tags by scripts/pali-numbers/run.mts check-packets, by the rules in passbar.json plants.rules.",
      seed: bar.plants.seed,
      drawnAt: new Date().toISOString(),
      plants: places.map((p, i) => ({ n: i + 1, at: p, kind: kindOrder[i] })),
    };
    mkdirSync(KEY_DIR, { recursive: true });
    writeFileSync(KEY, JSON.stringify(key, null, 1) + "\n");
  }
  write(W("plants", "key.sha256"), `${sha256(readFileSync(KEY))}  key.json (kept outside the repo until the full check is scored)\n`);
  const files = ["README.md", "FORMAT.md", "passbar.json", "SOURCES.md", "plants/key.sha256"];
  write(W("freeze.sha256"), files.map((f) => `${sha256(readFileSync(W(f)))} *${f}`).join("\n") + `\n# taken ${new Date().toISOString()}, before any tagging\n`);
  console.log(readFileSync(W("freeze.sha256"), "utf8"));
}

/** The packets both passes read: each verse in full, then its words numbered. Pali only. */
function packets() {
  PACKETS.forEach(([a, z], k) => {
    const lines: string[] = [`# Packet ${k + 1}: chapters ${a}-${z}. Each verse, then its words: place<TAB>word.`, ""];
    for (let c = a; c <= z; c++)
      for (const vv of verses(c)) {
        lines.push(`## ${c}:${vv.v}  ${vv.t}`);
        for (const w of words(c, vv)) lines.push(`${at(w)}\t${w.w}`);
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
      for (const c of cs) if (!c.lemma || !lemmaKey(c.lemma) || !POS.has(c.pos)) problems.push(`${at(w)} bad component ${JSON.stringify(c)}`);
    }
  }
  for (const a of out.keys()) if (!byAt.has(a)) problems.push(`${a} is not a word of the text`);
  if (!quiet) {
    if (typed) console.error(`${dir}: ${typed} words retyped (not byte-equal to the text; the place decides, the text's word is used)`);
    if (problems.length) {
      console.error(`${dir}: ${problems.length} problems`);
      for (const p of problems.slice(0, 40)) console.error(`  ${p}`);
    }
  }
  if (problems.length) throw new Error(`${dir}: fix the problems above first`);
  return out;
}

function compare() {
  const A = readPass("a-pass-a");
  const B = readPass("b-pass-b");
  let comps = 0, same = 0, strict = 0, wordsSame = 0;
  const perCh = new Map<number, [number, number]>();
  const dis: (string | number)[][] = [];
  for (const w of all) {
    const a = parseComps(A.get(at(w))!.comps);
    const b = parseComps(B.get(at(w))!.comps);
    const bKeys = b.map((c) => lemmaKey(c.lemma));
    const bIds = b.map((c) => idKey(c.lemma, c.pos));
    const pc = perCh.get(w.c) ?? [0, 0];
    for (const c of a) {
      comps++;
      pc[0]++;
      if (bIds.includes(idKey(c.lemma, c.pos))) strict++;
      if (bKeys.includes(lemmaKey(c.lemma))) {
        same++;
        pc[1]++;
      }
    }
    perCh.set(w.c, pc);
    const whole = JSON.stringify(a.map((c) => idKey(c.lemma, c.pos))) === JSON.stringify(bIds);
    if (JSON.stringify(a.map((c) => lemmaKey(c.lemma))) === JSON.stringify(bKeys)) wordsSame++;
    // (METHOD-CHANGES 1) only words whose ids would differ go to the ruler; an -in/-ī spelling alone does not
    if (!whole) dis.push([at(w), w.w, A.get(at(w))!.comps, B.get(at(w))!.comps]);
  }
  const res = {
    components: comps,
    lemmaAgree: same,
    lemmaShare: +(same / comps).toFixed(4),
    lemmaBar: bar.agreement.min,
    strictIdKeyAgree: strict,
    strictIdKeyShare: +(strict / comps).toFixed(4),
    words: all.length,
    wholeWordSame: wordsSame,
    wholeWordShare: +(wordsSame / all.length).toFixed(4),
    perChapter: Object.fromEntries([...perCh].map(([c, [n, s]]) => [c, +(s / n).toFixed(4)])),
    sentToRuler: dis.length,
    passed: same / comps >= bar.agreement.min,
  };
  write(W("rounds", "c-compare", "agreement.json"), JSON.stringify(res, null, 1) + "\n");
  write(W("rounds", "c-compare", "disagreements.tsv"), tsv(["at", "word", "pass_a", "pass_b"], dis));
  console.log(res);
}

/** The ruler's packets: each disagreement with its verse, about 250 a packet, by chapter. */
function rulePackets() {
  const dis = rows(W("rounds", "c-compare", "disagreements.tsv"));
  const groups: Record<string, string>[][] = [[]];
  let lastCh = 0;
  for (const d of dis) {
    const c = chOf(d.at);
    if (groups.at(-1)!.length >= 250 && c !== lastCh) groups.push([]);
    groups.at(-1)!.push(d);
    lastCh = c;
  }
  groups.forEach((list, g) => {
    const lines = [`# Rulings packet ${g + 1}: ${list.length} words. For each: the verse, then place<TAB>word<TAB>pass A<TAB>pass B.`, ""];
    let lastV = "";
    for (const d of list) {
      const v = verseOf(d.at);
      if (v !== lastV) lines.push("", `## ${v}  ${verseText.get(v)}`), (lastV = v);
      lines.push(`${d.at}\t${d.word}\tA: ${d.pass_a}\tB: ${d.pass_b}`);
    }
    write(W("rounds", "d-rulings", `packet-${g + 1}.txt`), lines.join("\n") + "\n");
    console.log(`d-rulings/packet-${g + 1}.txt: ${list.length}`);
  });
}

/* ---------------------------------------------------------------- the final tags, layered */

type Final = { at: string; word: string; comps: Comp[]; src: string };
/** Lemma joins: e-glosses/joins*.tsv, then i-homographs/joins*.tsv (from = lemma~pos, to = lemma~pos). */
function joins(): Map<string, Comp> {
  const out = new Map<string, Comp>();
  for (const r of [...roundRows("e-glosses", "joins"), ...roundRows("i-homographs", "joins"), ...roundRows("q-repair", "applied-joins"), ...roundRows("r-fable", "applied-joins"), ...roundRows("s-fable2", "applied-joins")].filter((x) => x.from && x.to)) {
    const [lemma, pos] = r.to.split("~");
    const from = parseComps(r.from)[0];
    // a later join of the target follows on
    for (const [k, v] of out) if (idKey(v.lemma, v.pos) === idKey(from.lemma, from.pos)) out.set(k, { lemma, pos });
    out.set(idKey(from.lemma, from.pos), { lemma: lemma.normalize("NFC"), pos });
  }
  return out;
}
/** Retags of single places by the homograph round (i-homographs/retag*.tsv: at, k, to). */
function retags(): Map<string, Comp> {
  return new Map([...roundRows("i-homographs", "retag"), ...roundRows("q-repair", "applied-retag"), ...roundRows("r-fable", "applied-retag"), ...roundRows("s-fable2", "applied-retag")].map((r) => [`${r.at}#${r.k}`, parseComps(r.to)[0]]));
}
function rawTags(): Final[] {
  const A = readPass("a-pass-a", true);
  const ruled = new Map(roundRows("d-rulings", "rulings").map((r) => [r.at, r]));
  const fixed = new Map([...roundRows("h-check-rulings", "applied"), ...roundRows("q-repair", "applied-words"), ...roundRows("r-fable", "applied-words"), ...roundRows("s-fable2", "applied-words")].filter((r) => r.components).map((r) => [r.at, r]));
  const J = joins();
  const R = retags();
  return all.map((w) => {
    const a = at(w);
    const src = fixed.has(a) ? "check" : ruled.has(a) ? "ruling" : "agreed";
    const raw = fixed.get(a)?.components ?? ruled.get(a)?.components ?? A.get(a)!.comps;
    const comps = parseComps(raw).map((c, k) => R.get(`${a}#${k}`) ?? J.get(idKey(c.lemma, c.pos)) ?? c);
    return { at: a, word: w.w, comps, src };
  });
}
/** The layered tags, then each lemma's most common spelling and part of speech at every place. */
function finalTags(): Final[] {
  const raw = rawTags();
  const tally = new Map<string, Map<string, number>>();
  for (const f of raw)
    for (const c of f.comps) {
      const k = idKey(c.lemma, c.pos);
      const t = tally.get(k) ?? new Map<string, number>();
      t.set(`${c.lemma}~${c.pos}`, (t.get(`${c.lemma}~${c.pos}`) ?? 0) + 1);
      tally.set(k, t);
    }
  const best = new Map([...tally].map(([k, t]) => [k, [...t].sort((x, y) => y[1] - x[1])[0][0].split("~")]));
  return raw.map((f) => ({
    ...f,
    comps: f.comps.map((c) => {
      const [lemma, pos] = best.get(idKey(c.lemma, c.pos))!;
      return { lemma, pos };
    }),
  }));
}
type Lemma = { id: string; key: string; lemma: string; pos: string; count: number; first: string };
/** Lemmas in first-appearance order: idKey -> {id, lemma, pos, count}. */
function lemmas(fin: Final[]): Map<string, Lemma> {
  const out = new Map<string, Lemma>();
  // ids are kept from the data the common-word sample drew from (rounds/r-fable/s3/frozen, METHOD-CHANGES 11): an entry
  // that existed then keeps its id; a new entry takes the next number after the highest id; an id left unused stays so
  const pinned = new Map<string, string>();
  const snap = W("rounds", "r-fable", "s3", "frozen", "current", "lexicon.tsv");
  if (existsSync(snap)) for (const r of rows(snap)) pinned.set(idKey(r.lemma, r.pos), r.id);
  let n = Math.max(0, ...[...pinned.values()].map((id) => Number(id.slice(6))));
  for (const f of fin)
    for (const c of f.comps) {
      const k = idKey(c.lemma, c.pos);
      const l = out.get(k);
      if (l) l.count++;
      else out.set(k, { id: pinned.get(k) ?? `VA-PLI${String(++n).padStart(4, "0")}`, key: k, lemma: c.lemma, pos: c.pos, count: 1, first: f.at });
    }
  return out;
}
function glosses(): Map<string, string> {
  const g = new Map(roundRows("e-glosses", "glosses").map((r) => [idKey(r.lemma, r.pos), r.gloss]));
  for (const r of [...roundRows("h-check-rulings", "gloss-fixes"), ...roundRows("i-homographs", "gloss-fixes"), ...roundRows("q-repair", "applied-gloss"), ...roundRows("r-fable", "applied-gloss"), ...roundRows("s-fable2", "applied-gloss"), ...roundRows("p-review", "gloss-fixes")]) g.set(idKey(r.lemma, r.pos), r.gloss);
  return g;
}
/** Per-place meanings: "at#k" (k = component index) -> {lemma key, here}. A here whose lemma changed since is not used. */
function heres(): Map<string, { key: string; here: string }> {
  // the latest row for a place whose lemma is the place's lemma now wins (a later row written for a lemma the place no
  // longer has, e.g. a round h fix before round i retagged the place, does not hide an earlier matching one)
  const now = new Map<string, string>();
  for (const f of finalTags()) f.comps.forEach((c, k) => now.set(`${f.at}#${k}`, idKey(c.lemma, c.pos)));
  const out = new Map<string, { key: string; here: string }>();
  for (const r of [...roundRows("f-here", "here-ruled"), ...roundRows("h-check-rulings", "here-fixes"), ...roundRows("i-homographs", "here-fixes"), ...roundRows("q-repair", "applied-here"), ...roundRows("r-fable", "applied-here"), ...roundRows("s-fable2", "applied-here"), ...roundRows("p-review", "here-fixes")]) {
    const p = `${r.at}#${r.k}`;
    const key = idKey(r.lemma, r.pos);
    if (out.has(p) && key !== now.get(p) && out.get(p)!.key === now.get(p)) continue;
    out.set(p, { key, here: r.here });
  }
  return out;
}
/** A short meaning that joins senses ("; " or ", "), or a pronoun: every place needs its own meaning. */
const multi = (g: string | undefined) => !!g && /; |, /.test(g);
const needsHere = (g: string | undefined, pos: string) => multi(g) || pos === "PRON";

function finalize() {
  const fin = finalTags();
  const L = lemmas(fin);
  const G = glosses();
  const H = heres();
  write(W("current", "dhp.tsv"), tsv(["at", "word", "components", "note"], fin.map((f) => [f.at, f.word, f.comps.map((c) => `${fmt([c])}=${L.get(idKey(c.lemma, c.pos))!.id}`).join("|"), f.src])));
  write(W("current", "lexicon.tsv"), tsv(["id", "lemma", "pos", "count", "first", "gloss"], [...L.values()].map((l) => [l.id, l.lemma, l.pos, l.count, l.first, G.get(l.key) ?? ""])));
  const hereRows: (string | number)[][] = [];
  const gaps: (string | number)[][] = [];
  for (const f of fin)
    f.comps.forEach((c, k) => {
      const key = idKey(c.lemma, c.pos);
      if (!needsHere(G.get(key), c.pos)) return;
      const h = H.get(`${f.at}#${k}`);
      if (h && h.key === key && h.here) hereRows.push([f.at, k, L.get(key)!.id, c.lemma, h.here]);
      else gaps.push([f.at, k, c.lemma, c.pos, G.get(key) ?? ""]);
    });
  write(W("current", "here.tsv"), tsv(["at", "k", "id", "lemma", "here"], hereRows));
  write(W("current", "here-gaps.tsv"), tsv(["at", "k", "lemma", "pos", "gloss"], gaps));
  const noGloss = [...L.values()].filter((l) => !G.get(l.key)).length;
  console.log(`finalize: ${fin.length} words (${fin.filter((f) => f.src !== "agreed").length} ruled or fixed), ${fin.reduce((n, f) => n + f.comps.length, 0)} components, ${L.size} lemmas, ${noGloss} without a meaning, ${hereRows.length} here meanings, ${gaps.length} places still needing one`);
}

/* ---------------------------------------------------------------- meanings */

/** The meanings packets: every lemma (without a meaning yet) with pos, count and up to two places, plus look-alikes. */
function glossPackets() {
  const fin = finalTags();
  const L = lemmas(fin);
  const G = glosses();
  const places = new Map<string, string[]>();
  for (const f of fin)
    for (const c of f.comps) {
      const k = idKey(c.lemma, c.pos);
      const p = places.get(k) ?? [];
      if (p.length < 2 && !p.includes(f.at)) p.push(f.at);
      places.set(k, p);
    }
  const todo = [...L.values()].filter((l) => !G.get(l.key));
  const n = Math.max(1, Math.ceil(todo.length / 650));
  const size = Math.ceil(todo.length / n);
  const tag = process.argv[3] ?? "";
  for (let g = 0; g < n; g++) {
    const lines = ["# Meanings packet: lemma~pos<TAB>count, then up to two places (place word | verse)", ""];
    for (const l of todo.slice(g * size, (g + 1) * size)) {
      lines.push(`${l.lemma}~${l.pos}\t${l.count}`);
      for (const p of places.get(l.key)!) lines.push(`    ${p} ${byAt.get(p)!.w} | ${verseText.get(verseOf(p))}`);
    }
    write(W("rounds", "e-glosses", `packet${tag}-${g + 1}.txt`), lines.join("\n") + "\n");
  }
  // look-alikes: same loose key (no diacritics, no doubled letters), different idKey (one word written two ways, or two words)
  const byLoose = new Map<string, Lemma[]>();
  for (const l of L.values()) byLoose.set(looseKey(l.lemma), [...(byLoose.get(looseKey(l.lemma)) ?? []), l]);
  const look = [...byLoose.values()].filter((x) => x.length > 1);
  const lines = [`# Look-alikes (${look.length} groups): same letters once diacritics and doubled letters are set aside, different lemma or part of speech. Each with one place.`];
  for (const x of look) lines.push(x.map((l) => `${l.lemma}~${l.pos} (${l.count}; ${l.first} ${byAt.get(l.first)!.w})`).join("   /   "));
  write(W("rounds", "e-glosses", `lookalikes${tag}.txt`), lines.join("\n") + "\n");
  console.log(`e-glosses: ${todo.length} lemmas in ${n} packets, ${look.length} look-alike groups`);
}

/** Per-place packets: every place still needing a here meaning, with its verse, in up to 4 packets by chapter. */
function herePackets() {
  const fin = finalTags();
  const G = glosses();
  const H = heres();
  const items: { p: number; v: string; line: string }[] = [];
  for (const f of fin)
    f.comps.forEach((c, k) => {
      const key = idKey(c.lemma, c.pos);
      const g = G.get(key);
      if (!needsHere(g, c.pos)) return;
      const h = H.get(`${f.at}#${k}`);
      if (h && h.key === key) return;
      items.push({ p: 0, v: verseOf(f.at), line: `${f.at}\t${k}\t${f.word}\t${fmt(f.comps)}\t${c.lemma}~${c.pos}\t${g}` });
    });
  const groups = Number(process.argv[5] ?? 4);
  const size = Math.ceil(items.length / groups);
  const tag = process.argv[3] ?? "";
  const dir = process.argv[4] ?? "f-here";
  for (let g = 0; g * size < items.length; g++) {
    const lines = ["# Per-place packet: place<TAB>component index<TAB>word<TAB>all its components<TAB>this component<TAB>its short meaning (senses split by \"; \" or \", \")"];
    let lastV = "";
    for (const it of items.slice(g * size, (g + 1) * size)) {
      if (it.v !== lastV) lines.push("", `## ${it.v}  ${verseText.get(it.v)}`), (lastV = it.v);
      lines.push(it.line);
    }
    write(W("rounds", dir, `packet${tag}-${g + 1}.txt`), lines.join("\n") + "\n");
  }
  console.log(`${dir}: ${items.length} places in ${Math.ceil(items.length / size || 0)} packets`);
}

/* ---------------------------------------------------------------- the full check, with plants */

type Shown = { lemma: string; pos: string; meaning: string };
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
        return { lemma: c.lemma, pos: c.pos, meaning: h && h.key === key && needsHere(G.get(key), c.pos) ? h.here : (G.get(key) ?? "") };
      }),
    );
  return out;
}
const content = (c: { pos: string }) => c.pos === "N" || c.pos === "V";
function checkPackets() {
  const key = JSON.parse(readFileSync(KEY, "utf8")) as { plants: { n: number; at: string; kind: string }[] };
  const shown = shownTags();
  const realised: Record<string, unknown>[] = [];
  const planted = new Map([...shown].map(([a, cs]) => [a, cs.map((c) => ({ ...c }))]));
  const keyed = new Set(key.plants.map((p) => p.at));
  const used = new Set<string>();
  for (const p of key.plants) {
    const kind = p.kind;
    let where = p.at;
    const idx = order.indexOf(p.at);
    let detail = "";
    if (kind === "drop") {
      // a real drop: this word, or the nearest following word with two or more components not used by another plant
      for (let d = 0; d < order.length; d++) {
        const a = order[(idx + d) % order.length];
        if (planted.get(a)!.length >= 2 && !used.has(a) && (d === 0 || !keyed.has(a))) {
          where = a;
          break;
        }
      }
      detail = `dropped ${JSON.stringify(planted.get(where)!.pop())}`;
    } else if (kind === "lemma") {
      const cs = planted.get(where)!;
      const ci = Math.max(0, cs.findIndex(content));
      const v = verseOf(where);
      const cands = [...order.slice(idx + 1).filter((a) => verseOf(a) === v), ...order.slice(0, idx).filter((a) => verseOf(a) === v).reverse(), ...order.slice(idx + 1)];
      let got: Shown | undefined;
      for (const a of cands) {
        got = shown.get(a)!.find((c) => content(c) && idKey(c.lemma, c.pos) !== idKey(cs[ci].lemma, cs[ci].pos));
        if (got) break;
      }
      detail = `${cs[ci].lemma} -> ${got!.lemma}`;
      cs[ci] = { ...got! };
    } else if (kind === "meaning") {
      const cs = planted.get(where)!;
      const ci = Math.max(0, cs.findIndex(content));
      let got = "";
      for (let d = 7; d < order.length + 7 && !got; d++) {
        const o = shown.get(order[(idx + d) % order.length])!.find((c) => c.meaning && c.meaning !== cs[ci].meaning && idKey(c.lemma, c.pos) !== idKey(cs[ci].lemma, cs[ci].pos));
        if (o) got = o.meaning;
      }
      detail = `${cs[ci].lemma}: meaning "${cs[ci].meaning}" -> "${got}"`;
      cs[ci].meaning = got;
    } else if (kind === "swap") {
      const v = verseOf(where);
      const mine = JSON.stringify(planted.get(where));
      const cands = [...order.slice(idx + 1).filter((a) => verseOf(a) === v), ...order.slice(0, idx).filter((a) => verseOf(a) === v).reverse()];
      const other = cands.find((a) => JSON.stringify(planted.get(a)) !== mine)!;
      const x = planted.get(where)!;
      planted.set(where, planted.get(other)!);
      planted.set(other, x);
      detail = `swapped with ${other}`;
      realised.push({ n: p.n, at: where, also: other, word: byAt.get(where)!.w, kind, detail });
      used.add(where);
      continue;
    }
    used.add(where);
    realised.push({ n: p.n, at: where, keyed: p.at, word: byAt.get(where)!.w, kind, detail });
  }
  // the realised plants stay outside the repo until scoring (the checkers may read the workbench)
  writeFileSync(path.join(KEY_DIR, "realised.json"), JSON.stringify(realised, null, 1) + "\n");
  PACKETS.forEach(([a, z], k) => {
    const lines = [`# Check packet ${k + 1}: chapters ${a}-${z}. Each verse, then each word: place<TAB>word<TAB>components (lemma ~ pos ~ meaning shown here), split by " | "`];
    for (let c = a; c <= z; c++)
      for (const vv of verses(c)) {
        lines.push("", `## ${c}:${vv.v}  ${vv.t}`);
        for (const w of words(c, vv)) lines.push(`${at(w)}\t${w.w}\t${planted.get(at(w))!.map((x) => `${x.lemma} ~ ${x.pos} ~ ${x.meaning}`).join(" | ")}`);
      }
    write(W("rounds", "g-check", `packet-${k + 1}.txt`), lines.join("\n") + "\n");
  });
  console.log(`g-check: ${PACKETS.length} packets, ${realised.length} plants realised (kept outside the repo until scoring); drops realised: ${realised.filter((r) => r.kind === "drop").length}`);
}

/** Score the plants against the checkers' findings (g-check/findings-N.tsv: at, problem, suggestion). */
function score() {
  const real = JSON.parse(readFileSync(path.join(KEY_DIR, "realised.json"), "utf8")) as { n: number; at: string; also?: string; kind: string; keyed?: string }[];
  const found = new Map<string, Record<string, string>[]>();
  for (const r of roundRows("g-check", "findings")) found.set(r.at, [...(found.get(r.at) ?? []), r]);
  const isCaught = (p: (typeof real)[number]) => found.has(p.at) || (!!p.also && found.has(p.also));
  const caught = real.filter(isCaught);
  const plantAts = new Set(real.flatMap((p) => [p.at, p.also ?? ""]));
  const realFindings = [...found.entries()].filter(([a]) => !plantAts.has(a)).flatMap(([, rs]) => rs);
  const drops = real.filter((p) => p.kind === "drop");
  const res = {
    plants: real.length,
    caught: caught.length,
    missed: real.filter((p) => !isCaught(p)).map((p) => `${p.at} ${p.kind}`),
    byKind: Object.fromEntries(["lemma", "meaning", "drop", "swap"].map((k) => [k, `${real.filter((p) => p.kind === k && isCaught(p)).length}/${real.filter((p) => p.kind === k).length}`])),
    drops: { inKey: drops.length, realised: drops.length, caught: drops.filter(isCaught).length, movedToAMultiComponentWord: drops.filter((p) => p.keyed && p.keyed !== p.at).length },
    minCaught: bar.plants.minCaught,
    passed: caught.length >= bar.plants.minCaught,
    realFindings: realFindings.length,
  };
  write(W("rounds", "g-check", "score.json"), JSON.stringify(res, null, 1) + "\n");
  const shown = shownTags();
  write(W("rounds", "h-check-rulings", "candidates.tsv"), tsv(["at", "word", "shown", "problem", "suggestion"], realFindings.map((r) => [r.at, byAt.get(r.at)?.w ?? "", fmtShown(shown, r.at), r.problem ?? "", r.suggestion ?? ""])));
  write(W("plants", "key.json"), readFileSync(KEY, "utf8"));
  write(W("plants", "realised.json"), readFileSync(path.join(KEY_DIR, "realised.json"), "utf8"));
  console.log(res);
}
const fmtShown = (shown: Map<string, Shown[]>, a: string) => shown.get(a)!.map((c) => `${c.lemma} ~ ${c.pos} ~ ${c.meaning}`).join(" | ");

/** Turn h-check-rulings/rulings*.tsv's yes rulings into applied.tsv (tags), gloss-fixes.tsv and here-fixes.tsv. */
function applyCheck() {
  const rs = roundRows("h-check-rulings", "rulings").filter((r) => r.ruling === "yes");
  const tags = rs.filter((r) => r.fix_kind === "tags" && r.components);
  for (const r of tags) for (const c of parseComps(r.components)) if (!lemmaKey(c.lemma) || !POS.has(c.pos)) throw new Error(`${r.at}: bad ${r.components}`);
  write(W("rounds", "h-check-rulings", "applied.tsv"), tsv(["at", "components", "reason"], tags.map((r) => [r.at, r.components, r.reason])));
  write(W("rounds", "h-check-rulings", "gloss-fixes.tsv"), tsv(["lemma", "pos", "gloss", "reason"], rs.filter((r) => r.fix_kind === "gloss").map((r) => [r.lemma, r.pos, r.gloss, r.reason])));
  write(W("rounds", "h-check-rulings", "here-fixes.tsv"), tsv(["at", "k", "lemma", "pos", "here", "reason"], rs.filter((r) => r.fix_kind === "here").map((r) => [r.at, r.k, r.lemma, r.pos, r.here, r.reason])));
  console.log(`apply-check: ${tags.length} tag fixes, ${rs.filter((r) => r.fix_kind === "gloss").length} meaning fixes, ${rs.filter((r) => r.fix_kind === "here").length} here fixes, ${rs.filter((r) => !["tags", "gloss", "here"].includes(r.fix_kind)).length} yes rulings without a usable fix`);
}

/* ---------------------------------------------------------------- one word, one id */

/** Round i: groups of entries with one loose key, and groups with one short meaning; each with two places. */
function homographs() {
  const fin = finalTags();
  const L = lemmas(fin);
  const G = glosses();
  const places = new Map<string, string[]>();
  for (const f of fin)
    for (const c of f.comps) {
      const k = idKey(c.lemma, c.pos);
      const p = places.get(k) ?? [];
      if (p.length < 2 && !p.includes(f.at)) p.push(f.at);
      places.set(k, p);
    }
  const groupBy = (keyOf: (l: Lemma) => string) => {
    const m = new Map<string, Lemma[]>();
    for (const l of L.values()) {
      const k = keyOf(l);
      if (k) m.set(k, [...(m.get(k) ?? []), l]);
    }
    return [...m.values()].filter((g) => g.length > 1);
  };
  const byLoose = groupBy((l) => looseKey(l.lemma));
  const byGloss = groupBy((l) => (G.get(l.key) ?? "").toLowerCase().trim());
  const show = (l: Lemma) => `${l.id} ${l.lemma}~${l.pos} "${G.get(l.key) ?? ""}" (${l.count}x; ${places.get(l.key)!.map((p) => `${p} ${byAt.get(p)!.w} | ${verseText.get(verseOf(p))}`).join(" || ")})`;
  const lines = [`# Round i: one word, one id. A: ${byLoose.length} groups with one spelling once diacritics and doubled letters are set aside. B: ${byGloss.length} groups with one short meaning.`, ""];
  byLoose.forEach((g, i) => lines.push(`A${i + 1}`, ...g.map((l) => `   ${show(l)}`), ""));
  byGloss.forEach((g, i) => lines.push(`B${i + 1}`, ...g.map((l) => `   ${show(l)}`), ""));
  // C: entries a ruling (round h) says hold two words; every place listed (rounds/i-homographs/split-candidates.tsv,
  // written by the coordinator from the round h rulings: METHOD-CHANGES 5)
  const split = rows(W("rounds", "i-homographs", "split-candidates.tsv"));
  split.forEach((r, i) => {
    const key = idKey(r.lemma, r.pos);
    const l = L.get(key);
    if (!l) return;
    lines.push(`C${i + 1}  (${r.why})`, `   ${l.id} ${l.lemma}~${l.pos} "${G.get(key) ?? ""}", every place:`);
    for (const f of fin) f.comps.forEach((c, k) => idKey(c.lemma, c.pos) === key && lines.push(`      ${f.at} k=${k} ${f.word} | ${verseText.get(verseOf(f.at))}`));
    lines.push("");
  });
  write(W("rounds", "i-homographs", "packet.txt"), lines.join("\n") + "\n");
  console.log(`i-homographs: ${byLoose.length} look-alike groups, ${byGloss.length} same-meaning groups`);
}

/* ---------------------------------------------------------------- the samples */

function sample1Draw() {
  const shown = shownTags();
  const f = W("rounds", "j-sample-1", "draw.json");
  if (existsSync(f)) throw new Error("already drawn");
  const s = bar.sample1;
  const pool = order.filter((a) => shown.get(a)!.some((c) => c.pos !== "NAME"));
  const picks = draw(pool, pool.length, s.seed); // the seed's full order; taken until 30
  const r = rng(`${s.seed}/component`);
  const items: Record<string, unknown>[] = [];
  const setAside: Record<string, unknown>[] = [];
  let fn = 0;
  for (const a of picks) {
    if (items.length >= s.size) break;
    const cs = shown.get(a)!.map((c, k) => ({ ...c, k })).filter((c) => c.pos !== "NAME");
    const c = cs[Math.floor(r() * cs.length)];
    const isFn = c.pos === "P" || c.pos === "PRON";
    if (isFn && fn >= s.size - s.minContent) {
      setAside.push({ at: a, k: c.k, lemma: c.lemma, pos: c.pos });
      continue;
    }
    if (isFn) fn++;
    items.push({ n: items.length + 1, at: a, word: byAt.get(a)!.w, k: c.k, lemma: c.lemma, pos: c.pos, meaning: c.meaning });
  }
  const G = glosses();
  write(f, JSON.stringify({ seed: s.seed, drawnAt: new Date().toISOString(), items, setAside }, null, 1) + "\n");
  write(
    W("rounds", "j-sample-1", "items.tsv"),
    tsv(
      ["n", "at", "word", "component", "all_components", "lemma", "pos", "meaning_here", "short_meaning", "verse"],
      items.map((i) => [i.n as number, i.at as string, i.word as string, i.k as number, fmtShown(shown, i.at as string), i.lemma as string, i.pos as string, i.meaning as string, G.get(idKey(i.lemma as string, i.pos as string)) ?? "", verseText.get(verseOf(i.at as string))!]),
    ),
  );
  console.log(`j-sample-1: ${items.length} items (${fn} pronouns/particles), ${setAside.length} set aside`);
}
function sample2Draw() {
  const fin = finalTags();
  const L = lemmas(fin);
  const G = glosses();
  const H = heres();
  const f = W("rounds", "k-sample-2", "draw.json");
  if (existsSync(f)) throw new Error("already drawn");
  const s = bar.sample2;
  const pool = [...L.values()].filter((l) => content(l)).map((l) => l.id);
  const picks = draw(pool, s.size, s.seed);
  const byId = new Map([...L.values()].map((l) => [l.id, l]));
  const placesOf = new Map<string, { at: string; k: number }[]>();
  for (const x of fin)
    x.comps.forEach((c, k) => {
      const id = L.get(idKey(c.lemma, c.pos))!.id;
      const p = placesOf.get(id) ?? [];
      if (p.length < 3) p.push({ at: x.at, k });
      placesOf.set(id, p);
    });
  const items = picks.map((id, n) => {
    const l = byId.get(id)!;
    const ps = placesOf.get(id)!.map((p) => {
      const h = H.get(`${p.at}#${p.k}`);
      const here = h && h.key === l.key && needsHere(G.get(l.key), l.pos) ? h.here : "";
      return `${p.at} ${byAt.get(p.at)!.w}${here ? ` [here: ${here}]` : ""} | ${verseText.get(verseOf(p.at))}`;
    });
    return { n: n + 1, id, lemma: l.lemma, pos: l.pos, count: l.count, gloss: G.get(l.key) ?? "", places: ps };
  });
  write(f, JSON.stringify({ seed: s.seed, drawnAt: new Date().toISOString(), poolSize: pool.length, items }, null, 1) + "\n");
  write(W("rounds", "k-sample-2", "items.tsv"), tsv(["n", "id", "lemma", "pos", "count", "short_meaning", "places"], items.map((i) => [i.n, i.id, i.lemma, i.pos, i.count, i.gloss, i.places.join(" || ")])));
  console.log(`k-sample-2: ${items.length} entries from a pool of ${pool.length}`);
}

/* ---------------------------------------------------------------- the repair round's samples (rounds/q-repair/ROUND.md) */

const RSEED1 = "dhammapada-pli-repair-places-2026-12-31";
const RSEED2 = "dhammapada-pli-repair-meanings-2026-12-31";
/** What the failed samples drew: their places, and the lemmas (idKey) of all their items: never drawn again. */
function oldDraws() {
  const j = JSON.parse(readFileSync(W("rounds", "j-sample-1", "draw.json"), "utf8")) as { items: { at: string; lemma: string; pos: string }[]; setAside: { at: string }[] };
  const k = JSON.parse(readFileSync(W("rounds", "k-sample-2", "draw.json"), "utf8")) as { items: { lemma: string; pos: string }[] };
  return { places: new Set([...j.items, ...j.setAside].map((i) => i.at)), lemmas: new Set([...j.items, ...k.items].map((i) => idKey(i.lemma, i.pos))) };
}
function repairGate(seed: string) {
  const R = W("rounds", "q-repair");
  if (!existsSync(path.join(R, "FROZEN.sha256"))) throw new Error("freeze the repaired data first (repair.mts freeze)");
  for (const l of readFileSync(path.join(R, "FROZEN.sha256"), "utf8").split("\n")) {
    const m = /^([0-9a-f]{64}) \*(.+)$/.exec(l.trim());
    if (m && sha256(readFileSync(W(m[2]))) !== m[1]) throw new Error(`${m[2]} changed since the freeze`);
  }
  if (!readFileSync(path.join(R, "ROUND.md"), "utf8").includes(seed)) throw new Error("the seed is not the one frozen in ROUND.md");
}
function sample1RepairDraw() {
  repairGate(RSEED1);
  const shown = shownTags();
  const f = W("rounds", "q-repair", "s1", "draw.json");
  if (existsSync(f)) throw new Error("already drawn");
  const s = bar.sample1;
  const old = oldDraws();
  const cands = (a: string) => shown.get(a)!.map((c, k) => ({ ...c, k })).filter((c) => c.pos !== "NAME" && !old.lemmas.has(idKey(c.lemma, c.pos)));
  const pool = order.filter((a) => !old.places.has(a) && cands(a).length);
  const picks = draw(pool, pool.length, RSEED1);
  const r = rng(`${RSEED1}/component`);
  const items: Record<string, string | number>[] = [];
  const setAside: Record<string, string | number>[] = [];
  let fn = 0;
  for (const a of picks) {
    if (items.length >= s.size) break;
    const cs = cands(a);
    const c = cs[Math.floor(r() * cs.length)];
    const isFn = c.pos === "P" || c.pos === "PRON";
    if (isFn && fn >= s.size - s.minContent) {
      setAside.push({ at: a, k: c.k, lemma: c.lemma, pos: c.pos });
      continue;
    }
    if (isFn) fn++;
    items.push({ n: items.length + 1, at: a, word: byAt.get(a)!.w, k: c.k, lemma: c.lemma, pos: c.pos, meaning: c.meaning });
  }
  const G = glosses();
  write(f, JSON.stringify({ seed: RSEED1, drawnAt: new Date().toISOString(), excludedPlaces: old.places.size, excludedLemmas: [...old.lemmas], poolSize: pool.length, items, setAside }, null, 1) + "\n");
  write(
    W("rounds", "q-repair", "s1", "items.tsv"),
    tsv(
      ["n", "at", "word", "component", "all_components", "lemma", "pos", "meaning_here", "short_meaning", "verse"],
      items.map((i) => [i.n, i.at, i.word, i.k, fmtShown(shown, i.at as string), i.lemma, i.pos, i.meaning, G.get(idKey(i.lemma as string, i.pos as string)) ?? "", verseText.get(verseOf(i.at as string))!]),
    ),
  );
  console.log(`q-repair/s1: ${items.length} items (${fn} pronouns/particles), ${setAside.length} set aside, pool ${pool.length}`);
}
function sample2RepairDraw() {
  repairGate(RSEED2);
  const fin = finalTags();
  const L = lemmas(fin);
  const G = glosses();
  const H = heres();
  const f = W("rounds", "q-repair", "s2", "draw.json");
  if (existsSync(f)) throw new Error("already drawn");
  const old = oldDraws();
  const pool = [...L.values()].filter((l) => content(l) && !old.lemmas.has(l.key)).map((l) => l.id);
  const picks = draw(pool, bar.sample2.size, RSEED2);
  const byId = new Map([...L.values()].map((l) => [l.id, l]));
  const placesOf = new Map<string, { at: string; k: number }[]>();
  for (const x of fin)
    x.comps.forEach((c, k) => {
      const id = L.get(idKey(c.lemma, c.pos))!.id;
      const p = placesOf.get(id) ?? [];
      if (p.length < 3) p.push({ at: x.at, k });
      placesOf.set(id, p);
    });
  const items = picks.map((id, n) => {
    const l = byId.get(id)!;
    const ps = placesOf.get(id)!.map((p) => {
      const h = H.get(`${p.at}#${p.k}`);
      const here = h && h.key === l.key && needsHere(G.get(l.key), l.pos) ? h.here : "";
      return `${p.at} ${byAt.get(p.at)!.w}${here ? ` [here: ${here}]` : ""} | ${verseText.get(verseOf(p.at))}`;
    });
    return { n: n + 1, id, lemma: shownLemma(l.lemma), pos: l.pos, count: l.count, gloss: G.get(l.key) ?? "", places: ps };
  });
  write(f, JSON.stringify({ seed: RSEED2, drawnAt: new Date().toISOString(), excludedLemmas: [...old.lemmas], poolSize: pool.length, items }, null, 1) + "\n");
  write(W("rounds", "q-repair", "s2", "items.tsv"), tsv(["n", "id", "lemma", "pos", "count", "short_meaning", "places"], items.map((i) => [i.n, i.id, i.lemma, i.pos, i.count, i.gloss, i.places.join(" || ")])));
  console.log(`q-repair/s2: ${items.length} entries from a pool of ${pool.length}`);
}

/* ---------------------------------------------------------------- round r (rounds/r-fable/ROUND.md) */

const RSEED3 = "dhammapada-pli-common-words-2026-12-31";
const AUDIT = "dhammapada-pli-recheck-audit-2026-12-31";
/** r: a random ~150 of round q's changes from packets 2-12, for a fresh strict checker (drawn before it starts). */
function auditDraw() {
  const f = W("rounds", "r-fable", "audit", "items.tsv");
  if (existsSync(f)) throw new Error("already drawn");
  if (!readFileSync(W("rounds", "r-fable", "ROUND.md"), "utf8").includes(AUDIT)) throw new Error("seed not in ROUND.md");
  const ch = rows(W("rounds", "q-repair", "changes.tsv")).filter((r) => Number(/-(\d+)\.tsv$/.exec(r.from_file)![1]) >= 2);
  const picks = draw(ch, 150, AUDIT);
  const head = ["n", "kind", "id", "lemma", "place", "old", "new", "ped", "reason", "from_file"];
  // what the data shows now for each (the re-check's value where it fixed one)
  const rk = new Map(roundRows("q-repair", "recheck").map((r) => [r.n, r]));
  write(f, tsv([...head, "q_recheck", "applied_value"], picks.map((r) => [...head.map((h) => r[h] ?? ""), rk.get(r.n)?.ruling ?? "", rk.get(r.n)?.ruling === "fix" ? rk.get(r.n)!.fixed_new : rk.get(r.n)?.ruling === "no" ? "(not applied)" : r.new])));
  write(W("rounds", "r-fable", "audit", "draw.json"), JSON.stringify({ seed: AUDIT, drawnAt: new Date().toISOString(), pool: ch.length, n: picks.map((r) => r.n) }, null, 1) + "\n");
  console.log(`audit: ${picks.length} of ${ch.length} changes`);
}
/** r5: 30 places among the 100 most frequent lemmas (names out; earlier sampled places out), after FROZEN.sha256. */
function sample3Draw() {
  const R = W("rounds", "r-fable");
  if (!existsSync(path.join(R, "FROZEN.sha256"))) throw new Error("freeze first");
  for (const l of readFileSync(path.join(R, "FROZEN.sha256"), "utf8").split("\n")) {
    const m = /^([0-9a-f]{64}) \*(.+)$/.exec(l.trim());
    if (m && sha256(readFileSync(W(m[2]))) !== m[1]) throw new Error(`${m[2]} changed since the freeze`);
  }
  if (!readFileSync(path.join(R, "ROUND.md"), "utf8").includes(RSEED3)) throw new Error("seed not in ROUND.md");
  const f = path.join(R, "s3", "draw.json");
  if (existsSync(f)) throw new Error("already drawn");
  const fin = finalTags();
  const L = lemmas(fin);
  const top = new Set([...L.values()].filter((l) => l.pos !== "NAME").sort((a, b) => b.count - a.count).slice(0, 100).map((l) => l.key));
  const shown = shownTags();
  const before = new Set(
    [W("rounds", "j-sample-1", "draw.json"), W("rounds", "q-repair", "s1", "draw.json")].flatMap((x) => {
      const d = JSON.parse(readFileSync(x, "utf8")) as { items: { at: string }[]; setAside?: { at: string }[] };
      return [...d.items, ...(d.setAside ?? [])].map((i) => i.at);
    }),
  );
  const cands = (a: string) => shown.get(a)!.map((c, k) => ({ ...c, k })).filter((c) => top.has(idKey(c.lemma, c.pos)));
  const pool = order.filter((a) => !before.has(a) && cands(a).length);
  const picks = draw(pool, 30, RSEED3);
  const r = rng(`${RSEED3}/component`);
  const G = glosses();
  const items = picks.map((a, n) => {
    const cs = cands(a);
    const c = cs[Math.floor(r() * cs.length)];
    return { n: n + 1, at: a, word: byAt.get(a)!.w, k: c.k, lemma: c.lemma, pos: c.pos, meaning: c.meaning };
  });
  write(f, JSON.stringify({ seed: RSEED3, drawnAt: new Date().toISOString(), top100: [...L.values()].filter((l) => top.has(l.key)).map((l) => `${shownLemma(l.lemma)}~${l.pos} ${l.count}`), excludedPlaces: before.size, poolSize: pool.length, items }, null, 1) + "\n");
  write(
    path.join(R, "s3", "items.tsv"),
    tsv(
      ["n", "at", "word", "component", "all_components", "lemma", "pos", "meaning_here", "short_meaning", "verse"],
      items.map((i) => [i.n, i.at, i.word, i.k, fmtShown(shown, i.at), shownLemma(i.lemma), i.pos, i.meaning, G.get(idKey(i.lemma, i.pos)) ?? "", verseText.get(verseOf(i.at))!]),
    ),
  );
  console.log(`r-fable/s3: ${items.length} items from ${pool.length} places`);
}

/* ---------------------------------------------------------------- the site's data */

/** data/strongs/pli/dhp.json (tags), dhp.here.json (per-place meanings), data/lexicon/pali-va.json (entries). */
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
  for (const l of L.values()) lex[l.id] = { lemma: shownLemma(l.lemma), gloss: G.get(l.key) ?? "", src: "VA", count: l.count };
  write(rel("data", "strongs", "pli", "dhp.json"), JSON.stringify(tags) + "\n");
  write(rel("data", "strongs", "pli", "dhp.here.json"), JSON.stringify(here) + "\n");
  write(rel("data", "lexicon", "pali-va.json"), JSON.stringify(lex) + "\n");
  console.log(`build: ${Object.keys(tags).length} verses, ${L.size} entries, ${Object.values(here).reduce((n, v) => n + Object.values(v).reduce((m, x) => m + Object.keys(x).length, 0), 0)} here meanings`);
}

/** RESULTS.json from the rounds' own outputs, against passbar.json. readyToShip only if every line passed. */
function results() {
  const J = (f: string) => JSON.parse(readFileSync(W(f), "utf8"));
  const agree = J("rounds/c-compare/agreement.json");
  const plants = J("rounds/g-check/score.json");
  const done = (f: string) => {
    if (!existsSync(W(f))) return {} as Record<string, number>;
    const l = readFileSync(W(f), "utf8").split("\n").find((x) => x.startsWith("#DONE")) ?? "";
    return Object.fromEntries([...l.matchAll(/(\w+)=(\d+)/g)].map((m) => [m[1], Number(m[2])]));
  };
  const s1 = done("rounds/j-sample-1/results.tsv");
  const s2 = done("rounds/k-sample-2/results.tsv");
  const fin = finalTags();
  const covered = fin.filter((f) => f.comps.length).length;
  const wrong = (s: Record<string, number>) => (s.wrong ?? 0) + (s.not_found ?? 0);
  const sampleLine = (s: Record<string, number>, b: { size: number; maxWrong: number }) => ({ ok: s.ok ?? 0, wrong: s.wrong ?? 0, notFound: s.not_found ?? 0, maxWrong: b.maxWrong, passed: (s.ok ?? 0) + wrong(s) === b.size && wrong(s) <= b.maxWrong });
  const G = glosses();
  const H = heres();
  let gaps = 0;
  for (const f of fin)
    f.comps.forEach((c, k) => {
      const key = idKey(c.lemma, c.pos);
      const h = H.get(`${f.at}#${k}`);
      if (needsHere(G.get(key), c.pos) && !(h && h.key === key && h.here)) gaps++;
    });
  const lines = {
    coverage: { words: all.length, withId: covered, skipped: all.length - covered, passed: covered === all.length },
    agreement: { lemmaShare: agree.lemmaShare, min: bar.agreement.min, strictIdKeyShare: agree.strictIdKeyShare, wholeWordShare: agree.wholeWordShare, perChapter: agree.perChapter, passed: agree.passed },
    plants: { caught: plants.caught, of: plants.plants, min: bar.plants.minCaught, missed: plants.missed, byKind: plants.byKind, drops: plants.drops, passed: plants.passed },
    hereMeanings: { placesWithoutOne: gaps, passed: gaps === 0 },
    sample1: sampleLine(s1, bar.sample1),
    sample2: sampleLine(s2, bar.sample2),
  };
  // the repair round (rounds/q-repair/ROUND.md, METHOD-CHANGES 6): new samples after the fixes; the failed lines stay
  const r1 = done("rounds/q-repair/s1/results.tsv");
  const r2 = done("rounds/q-repair/s2/results.tsv");
  const repaired = existsSync(W("rounds", "q-repair", "s1", "results.tsv"))
    ? { sample1: { ...sampleLine(r1, bar.sample1), seed: RSEED1 }, sample2: { ...sampleLine(r2, bar.sample2), seed: RSEED2 } }
    : null;
  const others = [lines.coverage, lines.agreement, lines.plants, lines.hereMeanings].every((l) => l.passed);
  const firstPassed = Object.values(lines).every((l) => l.passed);
  // round r (rounds/r-fable/ROUND.md, METHOD-CHANGES 8): after Fable's NO-GO, a third sample of the 100 most frequent
  // lemmas decides; until it is read, nothing ships
  const roundR = existsSync(W("rounds", "r-fable", "ROUND.md"));
  const r3 = done("rounds/r-fable/s3/results.tsv");
  const common = roundR ? { ...sampleLine(r3, bar.sample1), seed: RSEED3, read: existsSync(W("rounds", "r-fable", "s3", "results.tsv")) } : null;
  const passed = firstPassed || (!!repaired && others && repaired.sample1.passed && repaired.sample2.passed && (!common || (common.read && common.passed)));
  const L = lemmas(fin);
  const out = {
    scope: bar.scope,
    date: new Date().toISOString().slice(0, 10),
    lines,
    firstRecord: firstPassed ? "passed" : "FAILED (samples 1 and 2); kept as it is",
    repair: repaired,
    commonWordSample: common,
    lemmas: L.size,
    components: fin.reduce((n, f) => n + f.comps.length, 0),
    passed,
    readyToShip: passed,
    note: passed ? (firstPassed ? "every line of the frozen bar passed; wired behind the numbers switch, labelled beta" : (common ? "the first samples failed; after repair round q both new samples passed, and after round r (Fable's NO-GO) the common-word sample passed; wired behind the numbers switch, labelled beta" : "the first samples failed; after the repair round (q) both new samples passed the same bar; wired behind the numbers switch, labelled beta")) : "a line of the frozen bar failed: not wired",
  };
  write(W("RESULTS.json"), JSON.stringify(out, null, 1) + "\n");
  console.log(JSON.stringify(out, null, 1));
}

const steps: Record<string, () => void> = {
  info,
  step0,
  freeze,
  packets,
  compare,
  "rule-packets": rulePackets,
  finalize,
  "gloss-packets": glossPackets,
  "here-packets": herePackets,
  "check-packets": checkPackets,
  score,
  "apply-check": applyCheck,
  homographs,
  "sample1-draw": sample1Draw,
  "sample2-draw": sample2Draw,
  "repair-sample1-draw": sample1RepairDraw,
  "repair-sample2-draw": sample2RepairDraw,
  "audit-draw": auditDraw,
  "sample3-draw": sample3Draw,
  build,
  results,
};
if (!steps[step]) {
  console.error(`unknown step ${step}; one of ${Object.keys(steps).join(", ")}`);
  process.exit(1);
}
steps[step]();
