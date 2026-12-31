/**
 * Bhagavad Gita word numbers, the batch records after chapter 2: chapters 1, 3, 4, 5, 6 (workbench/gita-word-numbers/
 * chapters-1-3-6/), chapters 7-12 (chapters-7-12/) and chapters 13-18 (chapters-13-18/), chosen with GITA_BATCH (below).
 * The same method as chapter 2 (scripts/gita-words/run.mts, which this file does not import: run.mts runs its own
 * steps on import). Places are "ch:v:i". Nothing here writes into data/ except `ship`, which refuses unless this
 * batch's RESULTS.json says readyToShip.
 *   npx tsx scripts/gita-words/batch.mts <step>
 * Steps, in order: freeze | step0 | pass-a | packet-b | compare | merge | plant | score | apply-check | merge |
 *   gloss-packet | apply-gloss-pass | merge | j-packets | apply-j | merge | [7-12: here-packets | apply-here |
 *   apply-here-scan] | sample-words | sample-ai | ship (then here.mts build)
 * Batch 7-12: GITA_BATCH=7-12 npx tsx scripts/gita-words/batch.mts <step>; batch 13-18: GITA_BATCH=13-18 (also has
 *   `homographs`, run after merge and before the samples: DCS homograph pairs in use with one wording, to rule by retagging)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import os from "node:os";
import { deva, draw, iast, lemmaKey, rel, rng, sha256, verses, WB as WB2, words } from "./lib.mjs";
import { dictionary, mapChapter, readChapter, RAW, sandhiedSurface, senses, sounds, type DSent, type Mapped } from "./dcs.mjs";

/**
 * Which batch record (env GITA_BATCH): "1-3-6" (the second batch, default), "7-12" (the third,
 * workbench/gita-word-numbers/chapters-7-12/) or "13-18" (the fourth, chapters-13-18/). Each has its own folder, bar,
 * plants key and readyToShip. In "7-12" and "13-18" a shared entry's general short meaning is never changed (its FORMAT.md, "Shared entries"): a fix to one is
 * logged in shared-kept.tsv and its places get here meanings instead (round l of that record).
 */
export const BATCH = process.env.GITA_BATCH ?? "1-3-6";
type Conf = { chapters: number[]; dir: string; key: string; earlier: number[]; sharedFrozen: boolean; lastIdAtFreeze: number };
const CONFS: Record<string, Conf> = {
  "1-3-6": { chapters: [1, 3, 4, 5, 6], dir: "chapters-1-3-6", key: "ch1-3-6", earlier: [2], sharedFrozen: false, lastIdAtFreeze: 471 },
  "7-12": { chapters: [7, 8, 9, 10, 11, 12], dir: "chapters-7-12", key: "ch7-12", earlier: [1, 2, 3, 4, 5, 6], sharedFrozen: true, lastIdAtFreeze: 1194 },
  "13-18": { chapters: [13, 14, 15, 16, 17, 18], dir: "chapters-13-18", key: "ch13-18", earlier: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], sharedFrozen: true, lastIdAtFreeze: 1767 },
};
if (!CONFS[BATCH]) throw new Error(`unknown GITA_BATCH ${BATCH}`);
const CONF: Conf = CONFS[BATCH];
export const CHAPTERS = CONF.chapters;
/** An entry the site had before this batch (ids up to the last one given at its freeze): a "shared" entry. */
const sharedAtFreeze = (id: string) => Number(id.slice(6)) <= CONF.lastIdAtFreeze;
export const WB = path.join(WB2, CONF.dir);
/** "1-6" or "1-12": the chapters numbered before this batch (for helpers' packets). */
const EARLIER = `${Math.min(...CONF.earlier)}-${Math.max(...CONF.earlier)}`;
/** The record folder (under WB2) of an earlier chapter: chapter 2 is WB2 itself. */
const recordOf = (ch: number) => (ch === 2 ? "" : [1, 3, 4, 5, 6].includes(ch) ? "chapters-1-3-6" : ch <= 12 ? "chapters-7-12" : "chapters-13-18");
const KEY_DIR = path.join(os.homedir(), ".gita-word-plants", CONF.key);
const LEX = rel("data", "lexicon", "sanskrit-va.json");
const LEXB = path.join(WB, "lexicon.json");
const TAGS = rel("data", "strongs", "sanskrit", "gita.json");

const out = (p: string, body: string) => {
  mkdirSync(path.dirname(path.join(WB, p)), { recursive: true });
  writeFileSync(path.join(WB, p), body);
};
const lines = (f: string) =>
  existsSync(f)
    ? readFileSync(f, "utf8").replace(/\r/g, "").split("\n").slice(1).filter((l) => l && !l.startsWith("#"))
    : [];
const chOf = (at: string) => Number(at.split(":")[0]);
const verseOf = (at: string) => at.split(":").slice(0, 2).join(":");
const besant = (ch: number) =>
  new Map<string, string>(
    (JSON.parse(readFileSync(rel("data", "texts", "gita", "besant", "gita", `${ch}.json`), "utf8")).verses as { v: string; t: string }[]).map((v) => [v.v, v.t]),
  );
export const allKeys = () => CHAPTERS.flatMap((ch) => verses(ch).flatMap((v) => words(v.t).map((w) => `${ch}:${v.v}:${w.i}`)));

/* ---------------------------------------------------------------- freeze */

function freeze() {
  const key = path.join(KEY_DIR, "key.json");
  if (existsSync(path.join(WB, "freeze.sha256"))) throw new Error("already frozen: never refreeze");
  const bar = JSON.parse(readFileSync(path.join(WB, "passbar.json"), "utf8"));
  if (!existsSync(key)) {
    const kinds: string[] = [];
    for (const [k, n] of Object.entries(bar.plants.kinds as Record<string, number>)) for (let i = 0; i < n; i++) kinds.push(k);
    const keys = draw(allKeys(), kinds.length, bar.plants.seed);
    const order = draw(kinds, kinds.length, `${bar.plants.seed}/kinds`);
    const body = {
      about: `Gita ch ${CHAPTERS.join(", ")} word numbers: where the planted errors go (ch:verse:word index from 0) and their kind. Realised on the final tags by scripts/gita-words/batch.mts plant, by the rules in ../passbar.json plants.rules, within the word's chapter.`,
      seed: bar.plants.seed,
      drawnAt: new Date().toISOString(),
      plants: keys.map((k, i) => ({ n: i + 1, at: k, kind: order[i] })),
    };
    mkdirSync(KEY_DIR, { recursive: true });
    writeFileSync(key, JSON.stringify(body, null, 1) + "\n");
  }
  out("plants/key.sha256", `${sha256(readFileSync(key))}  key.json (kept outside the repo until the full check is scored)\n`);
  // a frozen copy of the site's dictionary at the freeze (the shared-entries test compares with it; SOURCES.md has its hash)
  if (CONF.sharedFrozen && !existsSync(path.join(WB, "freeze", "site-lexicon-at-freeze.json"))) out("freeze/site-lexicon-at-freeze.json", readFileSync(LEX, "utf8"));
  const files = ["README.md", "FORMAT.md", "passbar.json", "SOURCES.md", "plants/key.sha256"];
  out("freeze.sha256", files.map((f) => `${sha256(readFileSync(path.join(WB, f)))} *${f}`).join("\n") + `\n# taken ${new Date().toISOString()}, before any tagging\n`);
  console.log(`frozen: ${files.length} files; key ${key}`);
}

/* ---------------------------------------------------------------- DCS side, per chapter */

type Ch = { ch: number; sents: DSent[]; ws: ReturnType<typeof mapChapter>["ws"]; mapped: Mapped[]; byWord: Map<string, Mapped[]>; ourUnmatched: Map<number, string[]> };
let chCache: Ch[] | null = null;
function chapters(): Ch[] {
  if (chCache) return chCache;
  return (chCache = CHAPTERS.map((ch) => {
    const sents = readChapter(`${RAW}/bhagi-${String(ch).padStart(2, "0")}.conllu`);
    const { ws, mapped, ourUnmatched } = mapChapter(sents, ch, `${ch}:`);
    const byWord = new Map<string, Mapped[]>();
    for (const m of mapped) if (m.at) (byWord.get(m.at) ?? byWord.set(m.at, []).get(m.at)!).push(m);
    return { ch, sents, ws, mapped, byWord, ourUnmatched };
  }));
}

/** For comparing sandhied spellings (as run.mts): nasals before a consonant and at the end are one sound (N). */
function spell(s: string) {
  const ss = sounds(s);
  const V = /^(a|ā|i|ī|u|ū|ṛ|ṝ|e|ai|o|au)$/;
  return ss.map((x, i) => (/^[ṃṅñ]$/.test(x) || (/^[mn]$/.test(x) && (i === ss.length - 1 || !V.test(ss[i + 1]))) ? "N" : x));
}
function diffs(a: string[], b: string[]) {
  const n = a.length, m = b.length;
  const L = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const res: { a: string; b: string; at: number }[] = [];
  let i = 0, j = 0, ca = "", cb = "", start = -1;
  const flush = () => {
    if (ca || cb) res.push({ a: ca, b: cb, at: start });
    ca = cb = "";
    start = -1;
  };
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) flush(), i++, j++;
    else if (j < m && (i === n || L[i][j + 1] >= L[i + 1][j])) {
      if (start < 0) start = j;
      cb += b[j++];
    } else {
      if (start < 0) start = j;
      ca += a[i++];
    }
  }
  flush();
  return res;
}

function step0() {
  for (const { ch, sents, ws, byWord, ourUnmatched } of chapters()) {
    const rows: string[] = ["verse\tour_words\tours_iast\tdcs\tkind\tdetail"];
    const counts: Record<string, number> = {};
    const add = (r: string[], kind: string) => {
      rows.push(r.join("\t"));
      counts[kind] = (counts[kind] ?? 0) + 1;
    };
    const sentWords = new Map<DSent, string[]>();
    for (const [at, ms] of byWord) for (const m of ms) {
      const l = sentWords.get(m.sent) ?? sentWords.set(m.sent, []).get(m.sent)!;
      if (!l.includes(at)) l.push(at);
    }
    const wordAt = new Map(ws.map((w) => [w.at, w]));
    const order = (at: string) => ws.findIndex((w) => w.at === at);
    const seen = new Set<string>();
    // our words no DCS token landed on at all
    for (const w of ws) if (!byWord.has(w.at)) add([`${ch}:${w.v}`, w.at, w.iast, "", "no-dcs-token", "no DCS token mapped onto this word"], "no-dcs-token");
    for (const s of sents) {
      const ats = (sentWords.get(s) ?? []).sort((x, y) => order(x) - order(y));
      if (!ats.length) {
        add([String(ch), "", "", s.text, "dcs-only", `DCS sentence ${s.id} has no counterpart in our text`], "dcs-only");
        continue;
      }
      const surf = sandhiedSurface(s);
      const verse = `${ch}:${wordAt.get(ats[0])!.v}`;
      if (surf) {
        const ourCut = ats.map((a) => spell(wordAt.get(a)!.iast).join(""));
        const dcsCut = surf.map((x) => spell(x).join(""));
        if (ourCut.join("|") !== dcsCut.join("|") && ourCut.join("") === dcsCut.join("")) {
          const k = ats.join(",");
          if (!seen.has(k)) seen.add(k), add([verse, ats.join(" "), ats.map((a) => wordAt.get(a)!.iast).join(" "), surf.join(" "), "spacing", "same letters, cut into words differently"], "spacing");
          continue;
        }
        for (const d of diffs(spell(surf.join("")), spell(ats.map((a) => wordAt.get(a)!.iast).join("")))) {
          let pos = 0, hit = ats[0];
          for (const a of ats) {
            const len = spell(wordAt.get(a)!.iast).length;
            hit = a;
            if (d.at < pos + len) break;
            pos += len;
          }
          add([verse, hit, wordAt.get(hit)!.iast, surf.join(" "), "spelling", `DCS "${d.a || "-"}" / ours "${d.b || "-"}"`], "spelling");
        }
      } else {
        for (const a of ats) {
          const w = ws.findIndex((x) => x.at === a);
          const u = ourUnmatched.get(w);
          if (u && u.some((x) => !/^-[>](a|ā|i|ī|u|ū|e|o|ḥ|ṃ|y|v|r)$/.test(x) && !/^(a|ā|i|ī|u|ū|e|o|ai|au)>(a|ā|i|ī|u|ū|e|o|ai|au)$/.test(x)))
            add([verse, a, wordAt.get(a)!.iast, s.text, "unsandhied-only", `unmatched: ${u.join(" ")}`], "unsandhied-only");
        }
      }
    }
    out(`step0/differences-${ch}.tsv`, rows.join("\n") + "\n");
    console.log(`step0 ch ${ch}: ${sents.length} DCS sentences, ${ws.length} of our words;`, counts);
  }
}

/* ---------------------------------------------------------------- pass A, pass B packets, compare */

function passA() {
  const rows = ["at\tword\tcomponents\tnote"];
  let none = 0, toks = 0, n = 0;
  for (const { ws, byWord, mapped } of chapters()) {
    toks += mapped.length;
    for (const w of ws) {
      n++;
      const ms = byWord.get(w.at) ?? [];
      if (!ms.length) none++;
      const note = ms.filter((m) => m.cost >= 2).map((m) => `${m.tok.uns}: ${m.ops}`).join("; ");
      rows.push([w.at, w.w, ms.map((m) => `${m.tok.lemma}#${m.tok.lemmaId}`).join("|"), note].join("\t"));
    }
  }
  out("rounds/a-dcs/tags.tsv", rows.join("\n") + "\n");
  console.log(`pass A: ${n} words, ${toks} DCS tokens, ${none} words with no DCS token`);
}

function packetB() {
  for (const ch of CHAPTERS) {
    const en = besant(ch);
    const o: string[] = [];
    for (const v of verses(ch)) {
      o.push(`## ${ch}:${v.v}`, `Devanagari: ${v.t}`, `IAST: ${iast(v.t)}`, `Besant (English, for sense only): ${en.get(v.v) ?? ""}`);
      for (const w of words(v.t)) o.push(`${ch}:${v.v}:${w.i}\t${w.w}\t${iast(w.w)}`);
      o.push("");
    }
    out(`rounds/b-claude/packet-${ch}.txt`, o.join("\n"));
    console.log(`packet ch ${ch}: ${o.filter((l) => /^\d+:\d+:\d+\t/.test(l)).length} words`);
  }
}

type Row = { at: string; word: string; comps: string[]; note: string };
function readTags(file: string): Row[] {
  return lines(file).map((l) => {
    const [at, word, comps, note] = l.split("\t");
    return { at, word, comps: (comps ?? "").split("|").map((x) => x.trim()).filter(Boolean), note: note ?? "" };
  });
}
/** step0/variants.tsv (by hand): "ch:v:i" or a range "ch:v:i-ch:v:j". */
function stepZeroWords(): Set<string> {
  const s = new Set<string>();
  for (const l of lines(path.join(WB, "step0", "variants.tsv"))) {
    const at = l.split("\t")[0];
    const m = /^(\d+):(\d+):(\d+)-\1:\2:(\d+)$/.exec(at);
    if (m) for (let i = Number(m[3]); i <= Number(m[4]); i++) s.add(`${m[1]}:${m[2]}:${i}`);
    else if (at) s.add(at);
  }
  return s;
}

function compare() {
  const A = readTags(path.join(WB, "rounds", "a-dcs", "tags.tsv"));
  const B = new Map(CHAPTERS.flatMap((ch) => readTags(path.join(WB, "rounds", "b-claude", `tags-${ch}.tsv`))).map((r) => [r.at, r]));
  const variants = stepZeroWords();
  const per: Record<string, { comps: number; agree: number; words: number; whole: number }> = {};
  let missingB = 0, varWords = 0;
  const dis: string[] = ["at\tword\tpass_a (DCS)\tpass_b (Claude)\tA lemmas not in B\tB note"];
  for (const a of A) {
    const b = B.get(a.at);
    if (!b) {
      missingB++;
      continue;
    }
    if (b.word !== a.word) throw new Error(`pass B copied ${a.at} as ${b.word}, not ${a.word}`);
    const ak = a.comps.map((c) => lemmaKey(c.split("#")[0]));
    const bk = b.comps.map(lemmaKey);
    if (variants.has(a.at) || !ak.length) {
      varWords++;
      if (ak.join("|") !== bk.join("|")) dis.push([a.at, a.word, ak.join("|"), bk.join("|"), "(step-0 difference: not counted)", b.note].join("\t"));
      continue;
    }
    const p = (per[chOf(a.at)] ??= { comps: 0, agree: 0, words: 0, whole: 0 });
    p.words++;
    const pool = [...bk];
    const missing: string[] = [];
    for (const k of ak) {
      p.comps++;
      const i = pool.indexOf(k);
      if (i >= 0) p.agree++, pool.splice(i, 1);
      else missing.push(k);
    }
    if (ak.join("|") === bk.join("|")) p.whole++;
    else dis.push([a.at, a.word, ak.join("|"), bk.join("|"), missing.join(","), b.note].join("\t"));
  }
  const tot = Object.values(per).reduce((t, p) => ({ comps: t.comps + p.comps, agree: t.agree + p.agree, words: t.words + p.words, whole: t.whole + p.whole }), { comps: 0, agree: 0, words: 0, whole: 0 });
  const res = {
    words: A.length,
    wordsCompared: tot.words,
    stepZeroWordsLeftOut: varWords,
    missingInB: missingB,
    componentsA: tot.comps,
    componentsAgreeing: tot.agree,
    agreement: +(tot.agree / tot.comps).toFixed(4),
    wholeWordSame: tot.whole,
    wholeWordAgreement: +(tot.whole / tot.words).toFixed(4),
    disagreements: dis.length - 1,
    perChapter: Object.fromEntries(Object.entries(per).map(([c, p]) => [c, { ...p, agreement: +(p.agree / p.comps).toFixed(4), wholeWord: +(p.whole / p.words).toFixed(4) }])),
  };
  out("rounds/c-compare/agreement.json", JSON.stringify(res, null, 1) + "\n");
  out("rounds/c-compare/disagreements.tsv", dis.join("\n") + "\n");
  console.log(res);
}

/* ---------------------------------------------------------------- merge: final tags, ids, entries */

type Entry = { lemma: string; translit: string; gloss: string; def?: string; src: "DCS" | "DCSVA" | "VA"; dcs?: number };
type Comp = { lemma: string; dcs: number; id: string };
type Final = { at: string; word: string; comps: Comp[]; note: string };

function englishMeanings(m: string, max: number) {
  // as run.mts: German items, editorial notes and DCS's own markers dropped
  const GERMAN =
    /[äöüßÄÖÜ\uFFFC]|^(gleich\w*|und|der|die|das|ein|eine|einer|einem|seinen|etwas|irgend\w*|von|zu|mit|nicht|sich|danach|dement\w*|auch|auf|eh bien|fein)\b|\b(trotzen|weiden|aufsteigen|austeilen|suchen|Kuh|Rauch|Anschuldigung|Lebensunterhalt)\b|^\(?Vergleichs|^[A-ZÄÖÜ]\w*(ung|keit|heit)$|lich$/;
  return m
    .split(";")
    .map((x) => x.trim().replace(/^\[ibc\.\]\s*/, "").replace(/\s*\((a|p)\)$/, "").trim())
    .filter((x) => x && !GERMAN.test(x) && !/^\[(gramm|alchemy)/.test(x) && !/[\uFF00-\uFFFF]/.test(x))
    .slice(0, max);
}
const listFile = (f: string) => {
  const m = new Map<string, string[]>();
  for (const l of lines(f)) {
    const [at, comps] = l.split("\t");
    m.set(at.trim(), comps.split("|").map((x) => x.trim()).filter(Boolean));
  }
  return m;
};
/** Gloss fixes (id, gloss, reason), in the order applied; a later round wins. */
const GLOSS_FIX_FILES = [
  "f-check-rulings/gloss-fixes.tsv",
  "h-gloss-pass/gloss-fixes.tsv",
  "j-ai-gloss-recheck/gloss-fixes.tsv",
  // round n (chapter 2's record, ../rounds/n-fixes: dharma's general meaning in MW wording; METHOD-CHANGES 14);
  // batch 7-12 starts from the site's dictionary, which already has it
  ...(BATCH === "1-3-6" ? ["../../rounds/n-fixes/gloss-fixes.tsv"] : []),
  // batch 7-12, after its results: homographs kept apart (its METHOD-CHANGES 1); later batches: their review round p
  // (batch 13-18: round m, homographs before the samples)
  ...(CONF.sharedFrozen ? ["m-homographs/gloss-fixes.tsv", "o-homograph-fixes/gloss-fixes.tsv", "p-review-fixes/gloss-fixes.tsv"] : []),
];

export function baseLex(): Record<string, Entry> {
  return JSON.parse(readFileSync(LEX, "utf8"));
}

function merge() {
  const chs = chapters();
  const rulings = listFile(path.join(WB, "rounds", "d-rulings", "rulings.tsv"));
  // d-rulings has decision codes: at, decision, components, reason
  const ruled = new Map<string, string[]>();
  for (const l of lines(path.join(WB, "rounds", "d-rulings", "rulings.tsv"))) {
    const [at, , comps] = l.split("\t");
    ruled.set(at.trim(), comps.split("|").map((x) => x.trim()).filter(Boolean));
  }
  void rulings;
  const fixes = listFile(path.join(WB, "rounds", "f-check-rulings", "applied.tsv"));
  // retags (at, from, to, reason): batch 13-18's homograph round m (before the samples), then any review round p
  const retags = new Map(["m-homographs", "p-review-fixes"].flatMap((d) => lines(path.join(WB, "rounds", d, "retag.tsv"))).map((l) => {
    const [at, from, to] = l.split("\t").map((x) => x.trim());
    return [at, { from, to }];
  }));
  const used = new Map<string, number>();
  const semByDcs = new Map<number, Map<number, number>>();
  for (const c of chs)
    for (const s of c.sents)
      for (const t of s.toks) {
        if (!used.has(lemmaKey(t.lemma))) used.set(lemmaKey(t.lemma), t.lemmaId);
        const m = semByDcs.get(t.lemmaId) ?? semByDcs.set(t.lemmaId, new Map()).get(t.lemmaId)!;
        for (const x of t.sem) m.set(x, (m.get(x) ?? 0) + 1);
      }
  const dict = dictionary();
  const byWordKey = new Map<string, number>();
  const rank = (e: { grammar: string }) => (/^(pron|ind)$|P\.|Ā\./.test(e.grammar) ? 0 : 1);
  for (const [id, e] of dict) {
    if (/^\[gramm\.\]/.test(e.meanings)) continue;
    const k = lemmaKey(e.word);
    const had = byWordKey.get(k);
    if (had === undefined || rank(e) < rank(dict.get(had)!)) byWordKey.set(k, id);
  }
  const vaGloss = new Map<string, string>();
  for (const l of lines(path.join(WB, "va-glosses.tsv"))) vaGloss.set(l.split("\t")[0], l.split("\t")[1]);
  const base = baseLex();
  const prev: Record<string, Entry> = existsSync(LEXB) ? JSON.parse(readFileSync(LEXB, "utf8")) : {};
  const idOf = new Map<string, string>();
  const known = new Map<string, number>(); // lemma -> DCS id of an entry we already have (ruled lemmas reuse it)
  for (const [id, e] of [...Object.entries(base), ...Object.entries(prev)]) {
    const k = e.dcs ? `dcs:${e.dcs}` : `va:${lemmaKey(e.translit)}`;
    if (!idOf.has(k)) idOf.set(k, id);
    if (e.dcs && !known.has(lemmaKey(e.translit))) known.set(lemmaKey(e.translit), e.dcs);
  }
  let next = Math.max(0, ...[...Object.keys(base), ...Object.keys(prev)].map((k) => Number(k.slice(6)))) + 1;
  const allSem = new Set<number>();
  for (const m of semByDcs.values()) for (const k of m.keys()) allSem.add(k);
  const sense = senses(allSem);
  const lex: Record<string, Entry> = {};
  const finals: Final[] = [];
  for (const c of chs)
    for (const w of c.ws) {
      const fromA = (c.byWord.get(w.at) ?? []).map((m) => ({ lemma: m.tok.lemma, dcs: m.tok.lemmaId }));
      const r = fixes.get(w.at) ?? ruled.get(w.at);
      const comps = r
        ? r.map((l) => {
            const a = fromA.find((x) => lemmaKey(x.lemma) === lemmaKey(l));
            return { lemma: l, dcs: a?.dcs ?? used.get(lemmaKey(l)) ?? known.get(lemmaKey(l)) ?? byWordKey.get(lemmaKey(l)) ?? 0 };
          })
        : fromA;
      const o: Comp[] = [];
      for (const x of comps) {
        const key = x.dcs ? `dcs:${x.dcs}` : `va:${lemmaKey(x.lemma)}`;
        let id = idOf.get(key);
        if (!id) {
          id = `VA-SAN${String(next++).padStart(4, "0")}`;
          idOf.set(key, id);
        }
        if (!lex[id]) {
          if (base[id] && sharedAtFreeze(id)) lex[id] = { ...base[id] };
          else {
            const d = x.dcs ? dict.get(x.dcs) : undefined;
            const translit = d?.word ?? x.lemma;
            const sems = [...(semByDcs.get(x.dcs) ?? new Map<number, number>()).entries()].sort((a, b) => b[1] - a[1]);
            const gloss = [...new Set(sems.map(([k]) => sense.get(k)?.word?.replace(/\((a|p)\)$/, "").trim()).filter((s): s is string => !!s && englishMeanings(s, 1).length > 0))].slice(0, 3).join("; ");
            const mean = d ? englishMeanings(d.meanings, 4) : [];
            const g = gloss || mean.slice(0, 2).join("; ");
            lex[id] =
              d && g
                ? { lemma: deva(translit), translit, gloss: g, ...(mean.length ? { def: mean.join("; ") } : {}), src: "DCS", dcs: x.dcs }
                : { lemma: deva(translit), translit, gloss: vaGloss.get(translit) ?? "", src: "VA", ...(x.dcs ? { dcs: x.dcs } : {}) };
          }
        }
        o.push({ lemma: lex[id].translit, dcs: x.dcs, id });
      }
      // batch 7-12, review round p: a member moved to another id of the same lemma (retag.tsv: at, from, to, reason)
      const rt = retags.get(w.at);
      if (rt)
        for (const c of o)
          if (c.id === rt.from) {
            const to = base[rt.to] ?? prev[rt.to] ?? lex[rt.to];
            if (!to || lemmaKey(to.translit) !== lemmaKey(c.lemma)) throw new Error(`retag ${w.at}: ${rt.to} is not the same lemma`);
            c.id = rt.to;
            c.dcs = to.dcs ?? 0;
            if (!lex[rt.to]) lex[rt.to] = { ...to };
          }
      if (rt && !o.some((c) => c.id === rt.to)) throw new Error(`retag ${w.at}: ${rt.from} is not a member there`);
      finals.push({ at: w.at, word: w.w, comps: o, note: !o.length ? "skip: no lemma" : r ? (fixes.has(w.at) ? "check ruling" : "ruling") : rt ? "review retag" : "" });
    }
  // gloss fixes by id (never by spelling)
  for (const f of GLOSS_FIX_FILES)
    for (const l of lines(path.join(WB, "rounds", f))) {
      const [id, g] = l.split("\t").map((x) => x.trim());
      if (!id || !g) continue;
      // (an id this batch gave that a retag left unused keeps its entry; a homograph round may still word it apart)
      const e = lex[id] ?? (prev[id] && !sharedAtFreeze(id) && f.startsWith("m-") ? (lex[id] = { ...prev[id] }) : undefined);
      if (!e) throw new Error(`gloss fix ${f}: ${id} is not in use in this batch`);
      if (CONF.sharedFrozen && sharedAtFreeze(id)) throw new Error(`gloss fix ${f}: ${id} is shared (its general meaning is kept in this batch; log it in shared-kept.tsv)`);
      e.gloss = g;
      e.src = e.src === "VA" ? "VA" : "DCSVA";
    }
  for (const l of lines(path.join(WB, "rounds", "h-gloss-pass", "def-drops.tsv"))) {
    const [id, item] = l.split("\t");
    const e = lex[id];
    if (!e?.def) continue;
    if (CONF.sharedFrozen && sharedAtFreeze(id)) throw new Error(`def drop: ${id} is shared (kept in this batch)`);
    const left = e.def.split(";").map((x) => x.trim()).filter((x) => x && x !== item);
    if (left.length) e.def = left.join("; ");
    else delete e.def;
  }
  for (const [id, e] of Object.entries(prev)) if (!lex[id] && !base[id]) lex[id] = e; // ids given are kept
  const sorted = Object.fromEntries(Object.entries(lex).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(LEXB, "{\n" + Object.entries(sorted).map(([k, e]) => `${JSON.stringify(k)}:${JSON.stringify(e)}`).join(",\n") + "\n}\n");
  for (const ch of CHAPTERS) {
    const rows = ["at\tword\tcomponents\tnote", ...finals.filter((f) => chOf(f.at) === ch).map((f) => [f.at, f.word, f.comps.map((c) => `${c.lemma}=${c.id}`).join("|"), f.note].join("\t"))];
    out(`current/gita-${ch}.tsv`, rows.join("\n") + "\n");
  }
  const ids = Object.keys(lex);
  const newIds = ids.filter((i) => !sharedAtFreeze(i));
  const changed = ids.filter((i) => sharedAtFreeze(i) && base[i] && JSON.stringify(base[i]) !== JSON.stringify(lex[i]));
  const noGloss = Object.entries(lex).filter(([, e]) => !e.gloss).map(([k, e]) => `${k} ${e.translit}`);
  console.log(
    `merge: ${finals.length} words, ${finals.filter((f) => !f.comps.length).length} skipped; ${ids.length} entries (${ids.length - newIds.length} shared with earlier chapters, ${newIds.length} new: ${newIds[0]}..${newIds[newIds.length - 1]}; ${changed.length} shared changed); src`,
    Object.values(lex).reduce((m, e) => ((m[e.src] = (m[e.src] ?? 0) + 1), m), {} as Record<string, number>),
    `no gloss: ${noGloss.join(", ") || "none"}`,
  );
}

export function readFinal(): { rows: Final[]; lex: Record<string, Entry> } {
  const lex: Record<string, Entry> = JSON.parse(readFileSync(LEXB, "utf8"));
  const rows = CHAPTERS.flatMap((ch) =>
    readTags(path.join(WB, "current", `gita-${ch}.tsv`)).map((r) => ({
      at: r.at,
      word: r.word,
      note: r.note,
      comps: r.comps.map((c) => {
        const [lemma, id] = c.split("=");
        return { lemma, id, dcs: lex[id]?.dcs ?? 0 };
      }),
    })),
  );
  return { rows, lex };
}
const placesOf = (rows: Final[]) => {
  const p = new Map<string, string[]>();
  for (const r of rows) for (const c of r.comps) (p.get(c.id) ?? p.set(c.id, []).get(c.id)!).push(`${r.at} ${r.word}`);
  return p;
};
/** The places of an id in the chapters numbered before this batch (chapter 2; for batch 7-12 also 1, 3-6), for shared entries. */
function ch2Places(): Map<string, string[]> {
  const p = new Map<string, string[]>();
  const add = (at: string, word: string, comps: string) => {
    for (const c of comps.split("|")) {
      const id = c.split("=")[1];
      (p.get(id) ?? p.set(id, []).get(id)!).push(`${at} ${word}`);
    }
  };
  for (const l of lines(path.join(WB2, "current", "gita-2.tsv"))) {
    const [at, word, comps] = l.split("\t");
    add(`2:${at}`, word, comps);
  }
  for (const ch of CONF.earlier.filter((c) => c !== 2))
    for (const l of lines(path.join(WB2, recordOf(ch), "current", `gita-${ch}.tsv`))) {
      const [at, word, comps] = l.split("\t");
      add(at, word, comps);
    }
  return p;
}
/** Batch 7-12: a ruled fix to a shared entry's general meaning is not applied; it is kept here for round l (here meanings). */
const isShared = (id: string) => CONF.sharedFrozen && sharedAtFreeze(id);

/* ---------------------------------------------------------------- the full check */

type Shown = { lemma: string; gloss: string }[];
const shortG = (e: Entry | undefined): string => (e?.gloss || e?.def || "").split(";").slice(0, 2).join(";").trim();

function plantAndPacket() {
  const { rows, lex } = readFinal();
  const key = JSON.parse(readFileSync(path.join(KEY_DIR, "key.json"), "utf8")) as { plants: { n: number; at: string; kind: string }[] };
  const shown = new Map<string, Shown>(rows.map((r) => [r.at, r.comps.map((c) => ({ lemma: c.lemma, gloss: shortG(lex[c.id]) }))]));
  const fmt = (s: Shown) => s.map((c) => `${c.lemma} = ${c.gloss}`).join(" | ");
  const realised: { n: number; at: string; kind: string; also?: string; before: string; after: string }[] = [];
  for (const p of key.plants) {
    const order = rows.filter((r) => chOf(r.at) === chOf(p.at)).map((r) => r.at);
    const cur = shown.get(p.at)!;
    const before = fmt(cur);
    let kind = p.kind;
    if (kind === "drop" && cur.length < 2) kind = "lemma";
    const i = order.indexOf(p.at);
    const sameVerse = (j: number) => order[j] && verseOf(order[j]) === verseOf(p.at);
    let also: string | undefined;
    if (kind === "lemma") {
      const pick = [i + 1, i + 2, i + 3, i - 1, i - 2, i - 3].find((j) => sameVerse(j) && shown.get(order[j])![0].lemma !== cur[0].lemma);
      cur[0] = pick !== undefined ? { ...shown.get(order[pick])![0] } : { lemma: "gam", gloss: "go" };
    } else if (kind === "meaning") {
      for (let k = 5; k < order.length; k++) {
        const o = shown.get(order[(i + k) % order.length])![0];
        if (lemmaKey(o.lemma) !== lemmaKey(cur[0].lemma) && o.gloss && o.gloss !== cur[0].gloss) {
          cur[0] = { lemma: cur[0].lemma, gloss: o.gloss };
          break;
        }
      }
    } else if (kind === "drop") cur.pop();
    else if (kind === "swap") {
      const j = sameVerse(i + 1) ? i + 1 : i - 1;
      also = order[j];
      const other = shown.get(also)!;
      shown.set(also, cur.map((c) => ({ ...c })));
      shown.set(p.at, other.map((c) => ({ ...c })));
    }
    realised.push({ n: p.n, at: p.at, kind, also, before, after: fmt(shown.get(p.at)!) });
  }
  for (const ch of CHAPTERS) {
    const en = besant(ch);
    const o: string[] = [];
    for (const v of verses(ch)) {
      o.push(`## ${ch}:${v.v}`, `Devanagari: ${v.t}`, `IAST: ${iast(v.t)}`, `Besant (English, for sense only): ${en.get(v.v) ?? ""}`);
      for (const w of words(v.t)) {
        const at = `${ch}:${v.v}:${w.i}`;
        o.push(`${at}\t${w.w}\t${iast(w.w)}\t${fmt(shown.get(at) ?? [])}`);
      }
      o.push("");
    }
    out(`rounds/e-check/packet-${ch}.txt`, o.join("\n"));
  }
  writeFileSync(path.join(KEY_DIR, "realised.json"), JSON.stringify(realised, null, 1) + "\n");
  console.log(`packets: ${rows.length} words, ${realised.length} plants realised (kept beside the key, outside the repo)`);
}

function score() {
  const realised = JSON.parse(readFileSync(path.join(KEY_DIR, "realised.json"), "utf8")) as { n: number; at: string; kind: string; also?: string }[];
  const finds = CHAPTERS.flatMap((ch) => lines(path.join(WB, "rounds", "e-check", `findings-${ch}.tsv`)).map((l) => l.split("\t")));
  const flagged = new Set(finds.map((f) => f[0].trim()));
  const plantAt = new Set(realised.flatMap((p) => [p.at, p.also].filter(Boolean) as string[]));
  const caught = realised.filter((p) => flagged.has(p.at) || (p.also && flagged.has(p.also)));
  const real = finds.filter((f) => !plantAt.has(f[0].trim()));
  out(
    "rounds/e-check/score.json",
    JSON.stringify({ plants: realised.length, caught: caught.length, missed: realised.filter((p) => !caught.includes(p)).map((p) => `${p.n} ${p.at} ${p.kind}`), findings: finds.length, plantsAmongFindings: finds.length - real.length, realFindings: real.length }, null, 1) + "\n",
  );
  out("rounds/f-check-rulings/candidates.tsv", ["at\tproblem\tsuggested", ...real.map((f) => f.slice(0, 3).join("\t"))].join("\n") + "\n");
  console.log(`score: caught ${caught.length} of ${realised.length}; ${real.length} real findings`);
}

/** Check rulings (at, decision, kind, fix, reason) -> applied.tsv (members, by place) and gloss-fixes.tsv (by id). */
function applyCheck() {
  const dir = path.join(WB, "rounds", "f-check-rulings");
  const { rows } = readFinal();
  const byAt = new Map(rows.map((r) => [r.at, r]));
  const lem = ["at\tcomponents\treason"], gl = ["id\tgloss\tat\treason"];
  const conflicts = ["id\tlemma\tapplied\tapplied_from\tnot_applied\tnot_applied_from"];
  const kept = ["id\tlemma\truled_gloss\tat\treason"];
  for (const l of lines(path.join(dir, "rulings.tsv"))) {
    const [at, decision, kind, fix, reason] = l.split("\t").map((x) => (x ?? "").trim());
    if (decision.toLowerCase() !== "yes") continue;
    if (kind === "lemma") lem.push([at, fix.split("|").map((x) => x.trim()).join("|"), reason].join("\t"));
    else if (kind === "gloss") {
      // one fix may name several members: "lemma = gloss|lemma = gloss"
      for (const part of fix.split("|")) {
        const m = /^\s*([^=]+?)\s*=\s*(.+)$/.exec(part);
        if (!m) throw new Error(`gloss fix not "lemma = gloss": ${l}`);
        const ids = [...new Set((byAt.get(at)?.comps ?? []).filter((c) => c.lemma === m[1]).map((c) => c.id))];
        if (ids.length !== 1) throw new Error(`gloss fix for ${m[1]} at ${at}: ${ids.length} matching members`);
        if (isShared(ids[0])) {
          kept.push([ids[0], m[1], m[2].trim(), at, reason].join("\t"));
          continue;
        }
        const had = gl.find((x) => x.startsWith(`${ids[0]}\t`));
        // the first ruling for an id wins (as chapter 2); a different gloss from a later ruling is logged, not applied
        if (!had) gl.push([ids[0], m[2].trim(), at, reason].join("\t"));
        else if (had.split("\t")[1] !== m[2].trim()) conflicts.push([ids[0], m[1], had.split("\t")[1], had.split("\t")[2], m[2].trim(), at].join("\t"));
      }
    }
  }
  writeFileSync(path.join(dir, "applied.tsv"), lem.join("\n") + "\n");
  writeFileSync(path.join(dir, "gloss-fixes.tsv"), gl.join("\n") + "\n");
  writeFileSync(path.join(dir, "gloss-conflicts.tsv"), conflicts.join("\n") + "\n");
  if (CONF.sharedFrozen) writeFileSync(path.join(dir, "shared-kept.tsv"), kept.join("\n") + "\n");
  console.log(`apply-check: ${lem.length - 1} member fixes, ${gl.length - 1} gloss fixes, ${conflicts.length - 1} later different glosses for an id not applied, ${kept.length - 1} shared kept`);
}

/* ---------------------------------------------------------------- round h: short-meaning pass */

function glossPacket(parts = 3) {
  const { rows, lex } = readFinal();
  const places = placesOf(rows);
  const two = ch2Places();
  const base = baseLex();
  const ids = [...places.keys()].sort();
  const size = Math.ceil(ids.length / parts);
  for (let b = 0; b < parts; b++) {
    const o: string[] = [];
    for (const id of ids.slice(b * size, (b + 1) * size)) {
      const e = lex[id];
      const def = (e.def ?? "").split(";").map((x) => x.trim()).filter(Boolean);
      o.push(
        `## ${id}  ${e.translit}  ${e.lemma}  (src ${e.src}${sharedAtFreeze(id) ? (CONF.sharedFrozen ? `; SHARED with chapters ${EARLIER}` : "; SHARED with chapter 2") : "; new in this batch"})`,
        `gloss: ${e.gloss}`,
        ...def.map((d, i) => `def ${i + 1}: ${d}`),
        `places: ${(() => {
          const ps = [...new Set(places.get(id))];
          return ps.length > 40 ? `${ps.slice(0, 40).join(" ; ")} ; ... (+${ps.length - 40} more, ${ps.length} in all)` : ps.join(" ; ");
        })()}`,
        ...(sharedAtFreeze(id)
          ? [
              CONF.sharedFrozen
                ? `earlier chapters' places (SHARED: its short meaning is kept as it is; if it does not fit a place of this batch, propose the fitting meaning and it becomes a here meaning there): ${[...new Set(two.get(id) ?? [])].slice(0, 12).join(" ; ")}${(two.get(id)?.length ?? 0) > 12 ? " ; ..." : ""}`
                : `chapter 2 places (a new gloss must fit these too): ${[...new Set(two.get(id) ?? [])].join(" ; ")}`,
            ]
          : []),
        "",
      );
    }
    out(`rounds/h-gloss-pass/packet-${b + 1}.txt`, o.join("\n"));
  }
  console.log(`gloss packets: ${ids.length} entries in ${parts} parts (${ids.filter((i) => sharedAtFreeze(i)).length} shared)`);
}

function applyGlossPass() {
  const dir = path.join(WB, "rounds", "h-gloss-pass");
  const { lex } = readFinal();
  const gl = ["id\tgloss\treason"], dr = ["id\titem\treason"];
  const kept = ["id\tlemma\truled_gloss\truled_drop\treason"];
  for (const f of ["rulings-1.tsv", "rulings-2.tsv", "rulings-3.tsv", "rulings.tsv"])
    for (const l of lines(path.join(dir, f))) {
      const [id, decision, gloss, drop, reason] = l.split("\t").map((x) => (x ?? "").trim());
      if (!["yes", "fix", "add"].includes(decision)) continue;
      const e = lex[id];
      if (!e) throw new Error(`round h ruling for unknown id ${id}`);
      if (isShared(id)) {
        if (gloss || drop) kept.push([id, e.translit, gloss, drop, reason].join("\t"));
        continue;
      }
      if (gloss) gl.push([id, gloss, reason].join("\t"));
      const defs = (e.def ?? "").split(";").map((x) => x.trim()).filter(Boolean);
      for (const n of drop.split(",").map((x) => Number(x.trim())).filter(Boolean)) if (defs[n - 1]) dr.push([id, defs[n - 1], reason].join("\t"));
    }
  writeFileSync(path.join(dir, "gloss-fixes.tsv"), gl.join("\n") + "\n");
  writeFileSync(path.join(dir, "def-drops.tsv"), dr.join("\n") + "\n");
  if (CONF.sharedFrozen) writeFileSync(path.join(dir, "shared-kept.tsv"), kept.join("\n") + "\n");
  console.log(`apply-gloss-pass: ${gl.length - 1} gloss fixes, ${dr.length - 1} dropped def items, ${kept.length - 1} shared kept (here meanings instead)`);
}

/* ---------------------------------------------------------------- round j: AI-written meanings on the scan */

/** The AI-written meanings not already scan-checked for chapter 2: new entries with src DCSVA/VA, and shared ones this batch changed. */
function aiPool(): string[] {
  const { rows, lex } = readFinal();
  const base = baseLex();
  const inUse = placesOf(rows);
  return [...inUse.keys()]
    .filter((id) => (lex[id].src === "DCSVA" || lex[id].src === "VA") && (!sharedAtFreeze(id) || base[id].gloss !== lex[id].gloss))
    .sort();
}

function jPackets(parts: number) {
  const { rows, lex } = readFinal();
  const places = placesOf(rows);
  const two = ch2Places();
  const ids = aiPool();
  const size = Math.ceil(ids.length / parts);
  for (let b = 0; b < parts; b++) {
    const o = ["id\tlemma_iast\tlemma_devanagari\tshort_meaning\tlonger_meaning_dcs\tplaces"];
    for (const id of ids.slice(b * size, (b + 1) * size)) {
      const e = lex[id];
      o.push([id, e.translit, e.lemma, e.gloss, e.def ?? "", [...new Set([...(places.get(id) ?? []), ...(two.get(id) ?? [])])].join(" ; ")].join("\t"));
    }
    out(`rounds/j-ai-gloss-recheck/batch-${b + 1}.tsv`, o.join("\n") + "\n");
  }
  console.log(`j packets: ${ids.length} entries in ${parts} batches`);
}

function applyJ() {
  const dir = path.join(WB, "rounds", "j-ai-gloss-recheck");
  const { lex } = readFinal();
  const gl = ["id\tgloss\treason"];
  for (const l of lines(path.join(dir, "rulings.tsv"))) {
    const [id, decision, gloss, reason] = l.split("\t").map((x) => (x ?? "").trim());
    if (!["yes", "fix"].includes(decision) || !gloss) continue;
    if (!lex[id]) throw new Error(`round j ruling for unknown id ${id}`);
    gl.push([id, gloss, reason].join("\t"));
  }
  writeFileSync(path.join(dir, "gloss-fixes.tsv"), gl.join("\n") + "\n");
  console.log(`apply-j: ${gl.length - 1} gloss fixes`);
}

/* ---------------------------------------------------------------- the two Monier-Williams samples */

function sampleWords() {
  const dir = path.join(WB, "rounds", "g-mw-sample");
  if (existsSync(path.join(dir, "draw.json"))) throw new Error("sample 1 already drawn: never redraw");
  const bar = JSON.parse(readFileSync(path.join(WB, "passbar.json"), "utf8"));
  const { rows, lex } = readFinal();
  const r = rng(bar.dictionarySample.seed);
  const pool = rows.filter((x) => x.comps.length);
  const H = CONF.sharedFrozen ? hereFinal() : null;
  // batch 13-18 (its passbar.json dictionarySample.minContent): at least 20 of the 30 drawn members are content words.
  // A drawn member whose lemma is in functionWords is kept only while fewer than size - minContent are in; otherwise
  // that word is set aside (not put back) and the seed stream draws again.
  const fnWords = new Set<string>((bar.dictionarySample.functionWords ?? []).map(lemmaKey));
  const maxFn = bar.dictionarySample.minContent ? bar.dictionarySample.size - bar.dictionarySample.minContent : Infinity;
  let nFn = 0;
  const setAside: string[] = [];
  const items = [H ? "n\tat\tword\tcomponent\tid\tlemma_iast\tlemma_devanagari\there_meaning\tshort_meaning\tsrc" : "n\tat\tword\tcomponent\tid\tlemma_iast\tlemma_devanagari\tshort_meaning\tsrc"];
  for (let n = 1; n <= bar.dictionarySample.size && pool.length; n++) {
    const w = pool.splice(Math.floor(r() * pool.length), 1)[0];
    const k = Math.floor(r() * w.comps.length);
    const e = lex[w.comps[k].id];
    if (fnWords.has(lemmaKey(e.translit))) {
      if (nFn >= maxFn) {
        setAside.push(`${w.at} ${e.translit}`);
        n--;
        continue;
      }
      nFn++;
    }
    items.push([n, w.at, w.word, `${k + 1} of ${w.comps.length}`, w.comps[k].id, e.translit, e.lemma, ...(H ? [H.get(`${w.at} ${w.comps[k].id}`) ?? ""] : []), e.gloss, e.src].join("\t"));
  }
  out("rounds/g-mw-sample/items.tsv", items.join("\n") + "\n");
  out("rounds/g-mw-sample/draw.json", JSON.stringify({ seed: bar.dictionarySample.seed, drawnAt: new Date().toISOString(), lexiconSha256: sha256(readFileSync(LEXB)), ...(H ? { hereSha256: sha256(readFileSync(path.join(LDIR(), "here.tsv"))) } : {}), items: items.slice(1).map((l) => l.split("\t").slice(1, 5).join(" ")), ...(bar.dictionarySample.minContent ? { functionWordItems: nFn, contentItems: items.length - 1 - nFn, setAsideFunctionWords: setAside } : {}) }, null, 1) + "\n");
  console.log(`sample 1: ${items.length - 1} items${bar.dictionarySample.minContent ? ` (${items.length - 1 - nFn} content, ${nFn} function; ${setAside.length} set aside)` : ""}`);
}

function sampleAi() {
  const dir = path.join(WB, "rounds", "k-mw-sample-ai");
  if (existsSync(path.join(dir, "draw.json"))) throw new Error("sample 2 already drawn: never redraw");
  const bar = JSON.parse(readFileSync(path.join(WB, "passbar.json"), "utf8"));
  const { rows, lex } = readFinal();
  const places = placesOf(rows);
  const pool = aiPool();
  const r = rng(bar.aiGlossSample.seed);
  const left = [...pool];
  const items = ["n\tid\tlemma_iast\tlemma_devanagari\tshort_meaning\tsrc\tplaces"];
  for (let n = 1; n <= bar.aiGlossSample.size && left.length; n++) {
    const id = left.splice(Math.floor(r() * left.length), 1)[0];
    const e = lex[id];
    const H = CONF.sharedFrozen ? hereFinal() : null;
    const ps = [...new Set(places.get(id))].map((p) => {
      const h = H?.get(`${p.split(" ")[0]} ${id}`);
      return h ? `${p} [here: ${h}]` : p;
    });
    items.push([n, id, e.translit, e.lemma, e.gloss, e.src, ps.join(" ; ")].join("\t"));
  }
  out("rounds/k-mw-sample-ai/items.tsv", items.join("\n") + "\n");
  out("rounds/k-mw-sample-ai/draw.json", JSON.stringify({ seed: bar.aiGlossSample.seed, pool: pool.length, poolRule: bar.aiGlossSample.pool, drawnAt: new Date().toISOString(), lexiconSha256: sha256(readFileSync(LEXB)), ...(CONF.sharedFrozen ? { hereSha256: sha256(readFileSync(path.join(LDIR(), "here.tsv"))) } : {}), ids: items.slice(1).map((l) => l.split("\t")[1]) }, null, 1) + "\n");
  console.log(`sample 2: ${items.length - 1} of ${pool.length}`);
}

/* ---------------------------------------------------------------- round l of batch 7-12: here meanings (FORMAT.md, "Round l") */

const PRONOUNS = ["tad", "etad", "idam", "adas", "yad", "kim", "ka", "mad", "tvad", "asmad", "yuṣmad", "enad", "bhavat", "svayam"];
const LOADED = ["brahman", "dharma", "yoga", "ātman", "bhakti", "karman", "īśvara", "bhaj", "prakṛti", "puruṣa", "guṇa", "yajña", "saṃnyāsa", "mokṣa", "nirvāṇa"].map(lemmaKey);
const LDIR = () => path.join(WB, "rounds", "l-here-senses");
const gParts = (g: string) => g.split(";").map((x) => x.trim()).filter(Boolean);
const tsvRows = (f: string) => lines(f).map((l) => l.split("\t").map((x) => (x ?? "").trim()));

/** What each in-use id needs in round l, and at which places of this batch. */
function hereNeeds() {
  const { rows, lex } = readFinal();
  const pl = new Map<string, { at: string; word: string }[]>();
  for (const r of rows) for (const id of new Set(r.comps.map((c) => c.id))) (pl.get(id) ?? pl.set(id, []).get(id)!).push({ at: r.at, word: r.word });
  // round l of chapters 1-6: ids ruled several there (they stay several), and their here meanings (for consistency)
  const L = path.join(WB2, "rounds", "l-here-senses");
  const earlierSeveral = new Set(tsvRows(path.join(L, "here-ruled.tsv")).map((f) => f[1]));
  for (const f of tsvRows(path.join(L, "one-sense.tsv"))) if (f[1] === "several") earlierSeveral.add(f[0]);
  const earlierHere = new Map<string, string[]>();
  for (const f of tsvRows(path.join(L, "here.tsv"))) (earlierHere.get(f[1]) ?? earlierHere.set(f[1], []).get(f[1])!).push(`${f[0]} "${f[2]}"`);
  // batch 13-18: also round l of chapters 7-12 (an entry with a several-part short meaning that its rulers did not
  // agree was one sense, or that they ruled several, stays several; pronoun and kept places do not make an entry several)
  if (CONF.earlier.includes(7)) {
    const L7 = path.join(WB2, "chapters-7-12", "rounds", "l-here-senses");
    const lex7: Record<string, Entry> = JSON.parse(readFileSync(path.join(WB2, "chapters-7-12", "lexicon.json"), "utf8"));
    const agreed = new Set(tsvRows(path.join(L7, "one-sense.tsv")).filter((f) => f[1] === "agree").map((f) => f[0]));
    for (const f of tsvRows(path.join(L7, "one-sense.tsv"))) if (f[1] === "several") earlierSeveral.add(f[0]);
    for (const [id, e] of Object.entries(lex7)) if (gParts(e.gloss).length > 1 && !agreed.has(id)) earlierSeveral.add(id);
    for (const f of tsvRows(path.join(L7, "here.tsv"))) (earlierHere.get(f[1]) ?? earlierHere.set(f[1], []).get(f[1])!).push(`${f[0]} "${f[2]}"`);
  }
  // shared entries whose general meaning a ruling found not to fit (kept, not applied): by place (check) or every place (round h)
  const keptAt = new Map<string, Set<string>>();
  for (const f of tsvRows(path.join(WB, "rounds", "f-check-rulings", "shared-kept.tsv"))) (keptAt.get(f[0]) ?? keptAt.set(f[0], new Set()).get(f[0])!).add(f[3]);
  for (const f of tsvRows(path.join(WB, "rounds", "h-gloss-pass", "shared-kept.tsv"))) if (f[2]) for (const p of pl.get(f[0]) ?? []) (keptAt.get(f[0]) ?? keptAt.set(f[0], new Set()).get(f[0])!).add(p.at);
  const keptWhy = new Map<string, string>();
  for (const f of tsvRows(path.join(WB, "rounds", "f-check-rulings", "shared-kept.tsv"))) keptWhy.set(f[0], `${keptWhy.get(f[0]) ? keptWhy.get(f[0]) + " / " : ""}check ruling at ${f[3]}: "${f[2]}"`);
  for (const f of tsvRows(path.join(WB, "rounds", "h-gloss-pass", "shared-kept.tsv"))) if (f[2]) keptWhy.set(f[0], `${keptWhy.get(f[0]) ? keptWhy.get(f[0]) + " / " : ""}round h ruling: "${f[2]}"`);
  const need = new Map<string, { kinds: string[]; places: { at: string; word: string }[] }>();
  for (const [id, ps] of pl) {
    const e = lex[id];
    const k = lemmaKey(e.translit);
    const kinds: string[] = [];
    if (gParts(e.gloss).length > 1) kinds.push(earlierSeveral.has(id) ? `several (ruled several for chapters ${EARLIER})` : "parts");
    if (PRONOUNS.includes(k)) kinds.push("pronoun");
    if (LOADED.includes(k)) kinds.push("loaded");
    if (keptAt.has(id)) kinds.push("kept");
    if (kinds.length) need.set(id, { kinds, places: ps });
  }
  return { lex, need, earlierSeveral, earlierHere, keptAt, keptWhy, pl };
}

function herePackets(n: number) {
  const { lex, need, earlierHere, keptAt, keptWhy } = hereNeeds();
  const ids = [...need.keys()].sort();
  const bins: { ids: string[]; n: number }[] = Array.from({ length: n }, () => ({ ids: [], n: 0 }));
  for (const id of [...ids].sort((a, b) => need.get(b)!.places.length - need.get(a)!.places.length)) {
    const b = bins.reduce((x, y) => (y.n < x.n ? y : x));
    b.ids.push(id), (b.n += need.get(id)!.places.length);
  }
  mkdirSync(LDIR(), { recursive: true });
  bins.forEach((b, k) => {
    const o: string[] = [];
    for (const id of b.ids.sort()) {
      const e = lex[id];
      const nd = need.get(id)!;
      o.push(`## ${id}  ${e.translit}  ${e.lemma}  (src ${e.src}; ${sharedAtFreeze(id) ? `SHARED with chapters ${EARLIER}: its general meaning is not changed` : "new in this batch"})`);
      o.push(`needs: ${nd.kinds.join(", ")}`);
      o.push(`short meaning: ${e.gloss}`, `parts: ${gParts(e.gloss).map((p, i) => `(${i + 1}) ${p}`).join("  ")}`);
      if (e.def) o.push(`longer meaning: ${e.def}`);
      if (keptWhy.has(id)) o.push(`ruled not to fit (kept, not applied): ${keptWhy.get(id)}`);
      const eh = earlierHere.get(id) ?? [];
      if (eh.length) o.push(`here meanings it has in chapters ${EARLIER} (examples): ${eh.slice(0, 8).join("; ")}${eh.length > 8 ? ` ... (${eh.length})` : ""}`);
      o.push(`places (${nd.places.length}):`, ...nd.places.map((p) => `  ${p.at} ${p.word} (${iast(p.word)})${keptAt.get(id)?.has(p.at) ? "  [kept: needs a here meaning]" : ""}`), "");
    }
    writeFileSync(path.join(LDIR(), `packet-${k + 1}.txt`), o.join("\n"));
  });
  console.log(`here packets: ${ids.length} entries, ${ids.reduce((s, id) => s + need.get(id)!.places.length, 0)} places, in ${n} parts (${bins.map((b) => `${b.ids.length}/${b.n}`).join(", ")})`);
}

/** Rulings (rulings-<k>.tsv: id, at, decision, here, source, reason) -> here-ruled.tsv, one-sense.tsv, scan.tsv, gaps.tsv. */
function applyHere() {
  const { lex, need, earlierSeveral, keptAt, pl } = hereNeeds();
  const D = LDIR();
  const out = ["at\tid\there\tsource\treason"], one = ["id\tdecision\treason"];
  const set = new Map<string, string[]>();
  const none = new Set<string>();
  const oneSense = new Set<string>(), several = new Set<string>();
  for (let k = 1; existsSync(path.join(D, `rulings-${k}.tsv`)); k++)
    for (const [id, at, decision, here, source, reason] of tsvRows(path.join(D, `rulings-${k}.tsv`))) {
      if (!lex[id]) throw new Error(`rulings-${k}: unknown id ${id}`);
      if (at === "*") {
        one.push([id, decision, reason].join("\t"));
        if (decision === "agree") oneSense.add(id);
        else if (decision === "several") several.add(id);
        continue;
      }
      if (!(pl.get(id) ?? []).some((p) => p.at === at)) throw new Error(`rulings-${k}: ${id} is not a member at ${at}`);
      const key = `${at} ${id}`;
      if (set.has(key) || none.has(key)) throw new Error(`rulings-${k}: ${id} at ${at} twice`);
      if (!here) throw new Error(`rulings-${k}: empty here meaning for ${id} at ${at} (write - for none)`);
      if (here === "-") none.add(key);
      else set.set(key, [at, id, here, source, reason]);
    }
  const gaps: string[] = [];
  for (const [id, nd] of need) {
    const parts = gParts(lex[id].gloss).length;
    const sev = (parts > 1 && !oneSense.has(id)) || earlierSeveral.has(id) || several.has(id);
    if (oneSense.has(id) && earlierSeveral.has(id)) gaps.push(`${id} ${lex[id].translit}: ruled one sense, but chapters ${EARLIER} ruled it several`);
    for (const p of nd.places) {
      const key = `${p.at} ${id}`;
      const has = set.has(key);
      const k = nd.kinds;
      if (!has && sev) gaps.push(`${id} ${lex[id].translit} at ${p.at}: several-sense entry without a here meaning`);
      else if (!has && k.includes("pronoun")) gaps.push(`${id} ${lex[id].translit} at ${p.at}: pronoun without a here meaning`);
      else if (!has && keptAt.get(id)?.has(p.at)) gaps.push(`${id} ${lex[id].translit} at ${p.at}: shared meaning ruled not to fit, no here meaning`);
      else if (!has && k.includes("loaded") && !none.has(key)) gaps.push(`${id} ${lex[id].translit} at ${p.at}: tradition term not ruled`);
      if (none.has(key) && parts > 1) gaps.push(`${id} ${lex[id].translit} at ${p.at}: "none" on a several-part meaning`);
    }
  }
  const rows = [...set.values()];
  for (const r of rows) out.push(r.join("\t"));
  writeFileSync(path.join(D, "here-ruled.tsv"), out.join("\n") + "\n");
  writeFileSync(path.join(D, "one-sense.tsv"), one.join("\n") + "\n");
  writeFileSync(path.join(D, "gaps.tsv"), ["place", ...gaps].join("\n") + "\n");
  // here meanings not in the entry's own wording: read on the scan
  const uniq = new Map<string, string[]>();
  for (const [at, id, here] of rows) {
    const own = [...gParts(lex[id].gloss), ...(lex[id].def ?? "").split(";").map((x) => x.trim())].map((x) => x.toLowerCase());
    if (own.includes(here.toLowerCase()) || PRONOUNS.includes(lemmaKey(lex[id].translit))) continue;
    const k = `${id}\t${here}`;
    if (!uniq.has(k)) uniq.set(k, [id, lex[id].translit, here, lex[id].gloss, at]);
    else uniq.get(k)![4] += ` ; ${at}`;
  }
  writeFileSync(path.join(D, "scan.tsv"), ["id\tlemma_iast\there\tshort_meaning\tplaces", ...[...uniq.values()].map((f) => f.join("\t"))].join("\n") + "\n");
  console.log(`apply-here: ${rows.length} here meanings, ${none.size} ruled none, ${oneSense.size} entries one sense; ${uniq.size} distinct new wordings -> scan.tsv; GAPS ${gaps.length}${gaps.length ? ": " + gaps.slice(0, 6).join("; ") : ""}`);
}

/** scan-rulings.tsv (id, here, decision ok|fix, new_here, reason) -> here.tsv (final). A `no` must come with a fix. */
function applyHereScan() {
  const D = LDIR();
  const r = new Map<string, string[]>();
  for (const f of tsvRows(path.join(D, "scan-rulings.tsv"))) r.set(`${f[0]}\t${f[1]}`, f);
  const scan = tsvRows(path.join(D, "scan.tsv"));
  const missing = scan.filter((f) => !r.has(`${f[0]}\t${f[2]}`));
  if (missing.length) throw new Error(`scan: ${missing.length} new wordings not ruled: ${missing.slice(0, 5).map((f) => f[0] + " " + f[2]).join("; ")}`);
  const o = ["at\tid\there\tsource"];
  let changed = 0;
  for (const [at, id, here, source] of tsvRows(path.join(D, "here-ruled.tsv"))) {
    const s = r.get(`${id}\t${here}`);
    if (s && s[2] !== "ok" && !s[3]) throw new Error(`scan ruling ${id} "${here}": ${s[2]} without a new here meaning`);
    const h = s && s[2] !== "ok" ? (changed++, s[3]) : here;
    o.push([at, id, h, s ? `${source}; scan ${s[2]}` : source].join("\t"));
  }
  // review round p (here-fixes.tsv: at, id, here, reason): set or replace a here meaning at a place, later wins
  const { rows: fr } = readFinal();
  const members = new Map(fr.map((r) => [r.at, new Set(r.comps.map((c) => c.id))]));
  const byKey = new Map(o.slice(1).map((l) => [l.split("\t").slice(0, 2).join(" "), l]));
  let pSet = 0;
  for (const [at, id, h] of tsvRows(path.join(WB, "rounds", "p-review-fixes", "here-fixes.tsv"))) {
    if (!members.get(at)?.has(id)) throw new Error(`here fix: ${id} is not a member at ${at}`);
    byKey.set(`${at} ${id}`, [at, id, h, "review round p"].join("\t"));
    pSet++;
  }
  // a here meaning on an id a retag moved away is dropped (none expected)
  const order = new Map(fr.map((r, i) => [r.at, i]));
  const rows = [...byKey.values()].filter((l) => members.get(l.split("\t")[0])?.has(l.split("\t")[1]));
  rows.sort((a, b) => order.get(a.split("\t")[0])! - order.get(b.split("\t")[0])! || a.localeCompare(b));
  writeFileSync(path.join(D, "here.tsv"), [o[0], ...rows].join("\n") + "\n");
  console.log(`apply-here-scan: ${rows.length} here meanings (${changed} reworded after the scan; ${pSet} set by review round p)`);
}
const hereFinal = () => {
  if (!existsSync(path.join(LDIR(), "here.tsv"))) throw new Error("round l is not done (rounds/l-here-senses/here.tsv): no sample before it");
  return hereFinalMap();
};
const hereFinalMap = () => new Map(tsvRows(path.join(LDIR(), "here.tsv")).map((f) => [`${f[0]} ${f[1]}`, f[2]]));

/* ---------------------------------------------------------------- batch 13-18, round m: homographs before the samples */

/**
 * test-gita-words requires homographs (entries with one spelling) to keep their own short meanings. Chapters 7-12 met
 * that after their results and first reworded an id (cosmetic); the lesson: one word, one id. This lists, over the site's
 * dictionary plus this batch's, every spelling with two or more entries and one wording, with this batch's places of
 * each, so the coordinator can rule (retag places to one id in rounds/m-homographs/retag.tsv, or a gloss fix by id for a
 * real homograph pair) BEFORE either sample is drawn.
 */
function homographs() {
  const { rows, lex } = readFinal();
  const all: Record<string, Entry> = { ...baseLex(), ...lex };
  const places = placesOf(rows);
  const by = new Map<string, string[]>();
  for (const [id, e] of Object.entries(all)) by.set(e.translit, [...(by.get(e.translit) ?? []), id]);
  const o = ["translit\tids\tglosses\tdcs\tplaces_in_this_batch"];
  let clash = 0;
  for (const [t, ids] of by) {
    if (ids.length < 2) continue;
    const gl = ids.map((i) => all[i].gloss);
    const same = new Set(gl).size < gl.length;
    if (!same && !ids.some((i) => places.has(i))) continue;
    if (same) clash++;
    o.push([t + (same ? " (SAME WORDING)" : ""), ids.join(" "), gl.join(" / "), ids.map((i) => all[i].dcs ?? "-").join(" "), ids.map((i) => `${i}: ${[...new Set(places.get(i) ?? [])].join(", ") || "-"}`).join(" || ")].join("\t"));
  }
  out("rounds/m-homographs/homographs.tsv", o.join("\n") + "\n");
  console.log(`homographs: ${o.length - 1} spellings with two or more entries in use or clashing; ${clash} with one wording (to rule)`);
}

/* ---------------------------------------------------------------- ship: only when this batch's RESULTS.json says so */

function ship() {
  const res = JSON.parse(readFileSync(path.join(WB, "RESULTS.json"), "utf8"));
  if (res.readyToShip !== true || res.passed !== true) throw new Error("this batch is not ready to ship (RESULTS.json): nothing written");
  const { rows, lex } = readFinal();
  const base = baseLex();
  for (const [id, e] of Object.entries(lex)) base[id] = e;
  const sorted = Object.fromEntries(Object.entries(base).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(LEX, "{\n" + Object.entries(sorted).map(([k, e]) => `${JSON.stringify(k)}:${JSON.stringify(e)}`).join(",\n") + "\n}\n");
  const tags: Record<string, unknown[]> = JSON.parse(readFileSync(TAGS, "utf8"));
  for (const k of Object.keys(tags)) if (CHAPTERS.includes(Number(k.split(":")[0]))) delete tags[k];
  for (const r of rows) {
    if (!r.comps.length) continue;
    const [ch, v] = r.at.split(":");
    (tags[`${ch}:${v}`] ??= []).push([r.word, ...new Set(r.comps.map((c) => c.id))]);
  }
  const keys = Object.keys(tags).sort((a, b) => {
    const [ac, av] = a.split(":").map(Number), [bc, bv] = b.split(":").map(Number);
    return ac - bc || av - bv;
  });
  writeFileSync(TAGS, "{\n" + keys.map((k) => `${JSON.stringify(k)}:${JSON.stringify(tags[k])}`).join(",\n") + "\n}\n");
  console.log(`ship: ${Object.keys(lex).length} entries into sanskrit-va.json; chapters ${CHAPTERS.join(", ")} into gita.json (${keys.length} verses in all)`);
}

const cmd = process.argv[2];
if (cmd === "freeze") freeze();
else if (cmd === "step0") step0();
else if (cmd === "pass-a") passA();
else if (cmd === "packet-b") packetB();
else if (cmd === "compare") compare();
else if (cmd === "merge") merge();
else if (cmd === "plant") plantAndPacket();
else if (cmd === "score") score();
else if (cmd === "apply-check") applyCheck();
else if (cmd === "gloss-packet") glossPacket(Number(process.argv[3] ?? 3));
else if (cmd === "apply-gloss-pass") applyGlossPass();
else if (cmd === "j-packets") jPackets(Number(process.argv[3] ?? 4));
else if (cmd === "apply-j") applyJ();
else if (cmd === "sample-words") sampleWords();
else if (cmd === "sample-ai") sampleAi();
else if (cmd === "ship") ship();
else if (cmd === "here-packets") herePackets(Number(process.argv[3] ?? 5));
else if (cmd === "apply-here") applyHere();
else if (cmd === "apply-here-scan") applyHereScan();
else if (cmd === "homographs") homographs();
else if (cmd === "debug") {
  for (const at of process.argv.slice(3)) {
    const c = chapters().find((x) => x.ch === chOf(at))!;
    console.log(at, (c.byWord.get(at) ?? []).map((m) => `${m.tok.uns}(${m.tok.lemma}) c=${m.cost} ${m.ops}`).join(" | "));
  }
} else if (cmd) console.log("unknown step", cmd);
