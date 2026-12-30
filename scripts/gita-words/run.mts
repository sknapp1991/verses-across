/**
 * Bhagavad Gita chapter 2 word numbers (workbench/gita-word-numbers). Steps:
 *   npx tsx scripts/gita-words/run.mts step0     our Devanagari vs the DCS edition -> step0/differences.tsv
 *   npx tsx scripts/gita-words/run.mts pass-a    DCS tokens mapped onto our words -> rounds/a-dcs/tags.tsv
 *   npx tsx scripts/gita-words/run.mts compare   pass A vs pass B -> rounds/c-compare/
 * (later steps: see the bottom of this file)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import os from "node:os";
import { CHAPTER, deva, iast, lemmaKey, rel, rng, sha256, verses, WB, words } from "./lib.mjs";
import { dictionary, mapChapter, readChapter, sandhiedSurface, senses, sounds, type DSent, type Mapped } from "./dcs.mjs";

const out = (p: string, body: string) => {
  mkdirSync(path.dirname(path.join(WB, p)), { recursive: true });
  writeFileSync(path.join(WB, p), body);
};

/* ---------------------------------------------------------------- shared */

function passA() {
  const sents = readChapter();
  const { ws, mapped, ourUnmatched } = mapChapter(sents);
  const byWord = new Map<string, Mapped[]>();
  for (const m of mapped) if (m.at) (byWord.get(m.at) ?? byWord.set(m.at, []).get(m.at)!).push(m);
  return { sents, ws, mapped, byWord, ourUnmatched };
}

/** For comparing sandhied spellings: nasals before a consonant and at the end are one sound (N); no spaces or marks. */
function spell(s: string) {
  const t = sounds(s).join("·");
  const ss = t.split("·");
  const V = /^(a|ā|i|ī|u|ū|ṛ|ṝ|e|ai|o|au)$/;
  return ss.map((x, i) => (/^[ṃṅñ]$/.test(x) || (/^[mn]$/.test(x) && (i === ss.length - 1 || !V.test(ss[i + 1]))) ? "N" : x));
}
/** Segments where a and b differ (LCS over sounds), with a few sounds of context. */
function diffs(a: string[], b: string[]) {
  const n = a.length, m = b.length;
  const L = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const res: { a: string; b: string; at: number }[] = [];
  let i = 0, j = 0;
  let ca = "", cb = "", start = -1;
  const flush = () => {
    if (ca || cb) res.push({ a: ca, b: cb, at: start });
    ca = cb = "";
    start = -1;
  };
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) {
      flush();
      i++, j++;
    } else if (j < m && (i === n || L[i][j + 1] >= L[i + 1][j])) {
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

/* ---------------------------------------------------------------- step 0 */

function step0() {
  const { sents, ws, byWord, ourUnmatched } = passA();
  const rows: string[] = ["verse\tour_words\tours_iast\tdcs\tkind\tdetail"];
  const counts: Record<string, number> = {};
  const add = (r: string[], kind: string) => {
    rows.push(r.join("\t"));
    counts[kind] = (counts[kind] ?? 0) + 1;
  };
  // the words each sentence covers
  const sentWords = new Map<DSent, string[]>();
  for (const [at, ms] of byWord) for (const m of ms) {
    const l = sentWords.get(m.sent) ?? sentWords.set(m.sent, []).get(m.sent)!;
    if (!l.includes(at)) l.push(at);
  }
  const wordAt = new Map(ws.map((w) => [w.at, w]));
  const order = (at: string) => ws.findIndex((w) => w.at === at);
  let sandhied = 0, unsandhiedOnly = 0;
  const seenSpacing = new Set<string>();
  for (const s of sents) {
    const ats = (sentWords.get(s) ?? []).sort((x, y) => order(x) - order(y));
    if (!ats.length) {
      add([s.counter ? String(s.counter) : "?", "", "", s.text, "dcs-only", `DCS sentence ${s.id} has no counterpart in our text`], "dcs-only");
      continue;
    }
    const surf = sandhiedSurface(s);
    const ourIast = ats.map((a) => wordAt.get(a)!.iast).join(" ");
    const verse = wordAt.get(ats[0])!.v;
    if (surf) {
      sandhied++;
      // spacing: DCS and our text cut the line into different surface words
      const ourCut = ats.map((a) => spell(wordAt.get(a)!.iast).join(""));
      const dcsCut = surf.map((x) => spell(x).join(""));
      if (ourCut.join("|") !== dcsCut.join("|") && ourCut.join("") === dcsCut.join("")) {
        const k = `${verse}|${ats.join(",")}`;
        if (!seenSpacing.has(k)) {
          seenSpacing.add(k);
          add([verse, ats.join(" "), ourIast, surf.join(" "), "spacing", "same letters, cut into words differently"], "spacing");
        }
        continue;
      }
      for (const d of diffs(spell(surf.join("")), spell(ats.map((a) => wordAt.get(a)!.iast).join("")))) {
        // which of our words the difference touches
        let pos = 0, hit = ats[0];
        for (const a of ats) {
          const len = spell(wordAt.get(a)!.iast).length;
          if (d.at < pos + len) {
            hit = a;
            break;
          }
          pos += len;
          hit = a;
        }
        add([verse, hit, wordAt.get(hit)!.iast, surf.join(" "), "spelling", `DCS "${d.a || "-"}" / ours "${d.b || "-"}"`], "spelling");
      }
    } else {
      unsandhiedOnly++;
      // only the unsandhied (treebank) layer: report our sounds the alignment could not match to DCS sounds
      for (const a of ats) {
        const w = ws.findIndex((x) => x.at === a);
        const u = ourUnmatched.get(w);
        if (u && u.some((x) => !/^-[>](a|ā|i|ī|u|ū|e|o|ḥ|ṃ|y|v|r)$/.test(x) && !/^(a|ā|i|ī|u|ū|e|o|ai|au)>(a|ā|i|ī|u|ū|e|o|ai|au)$/.test(x)))
          add([verse, a, wordAt.get(a)!.iast, s.text, "unsandhied-only", `unmatched: ${u.join(" ")}`], "unsandhied-only");
      }
    }
  }
  out("step0/differences.tsv", rows.join("\n") + "\n");
  console.log(`step0: ${sents.length} DCS sentences (${sandhied} with a sandhied surface, ${unsandhiedOnly} unsandhied only); rows`, counts);
}

/* ---------------------------------------------------------------- pass A */

function writePassA() {
  const { ws, byWord, mapped } = passA();
  const rows = ["at\tword\tcomponents\tnote"];
  let none = 0;
  for (const w of ws) {
    const ms = byWord.get(w.at) ?? [];
    if (!ms.length) none++;
    const note = ms.filter((m) => m.cost >= 2).map((m) => `${m.tok.uns}: ${m.ops}`).join("; ");
    rows.push([w.at, w.w, ms.map((m) => `${m.tok.lemma}#${m.tok.lemmaId}`).join("|"), note].join("\t"));
  }
  out("rounds/a-dcs/tags.tsv", rows.join("\n") + "\n");
  console.log(`pass A: ${ws.length} words, ${mapped.length} DCS tokens, ${none} words with no DCS token`);
}

/* ---------------------------------------------------------------- compare */

type Row = { at: string; word: string; comps: string[]; note: string };
export function readTags(file: string): Row[] {
  return readFileSync(file, "utf8")
    .replace(/\r/g, "")
    .split("\n")
    .slice(1)
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => {
      const [at, word, comps, note] = l.split("\t");
      return { at, word, comps: (comps ?? "").split("|").filter(Boolean), note: note ?? "" };
    });
}

/** The words where our letters and DCS's differ (step0/variants.tsv, read by hand from differences.tsv); "21:0-21:3" = a range. */
export function stepZeroWords(): Set<string> {
  const s = new Set<string>();
  for (const l of readFileSync(path.join(WB, "step0", "variants.tsv"), "utf8").replace(/\r/g, "").split("\n").slice(1)) {
    const at = l.split("\t")[0];
    if (!at) continue;
    const m = /^(\d+):(\d+)-\1:(\d+)$/.exec(at);
    if (m) for (let i = Number(m[2]); i <= Number(m[3]); i++) s.add(`${m[1]}:${i}`);
    else s.add(at);
  }
  return s;
}

function compare() {
  const A = readTags(path.join(WB, "rounds", "a-dcs", "tags.tsv"));
  const B = new Map(readTags(path.join(WB, "rounds", "b-claude", "tags.tsv")).map((r) => [r.at, r]));
  const variants = stepZeroWords();
  let comps = 0, agree = 0, wholeSame = 0, wordsCompared = 0, missingB = 0, varWords = 0;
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
    if (variants.has(a.at)) {
      varWords++;
      if (ak.join("|") !== bk.join("|")) dis.push([a.at, a.word, ak.join("|"), bk.join("|"), "(step-0 difference: not counted)", b.note].join("\t"));
      continue;
    }
    wordsCompared++;
    const pool = [...bk];
    const missing: string[] = [];
    for (const k of ak) {
      comps++;
      const i = pool.indexOf(k);
      if (i >= 0) agree++, pool.splice(i, 1);
      else missing.push(k);
    }
    if (ak.join("|") === bk.join("|")) wholeSame++;
    else dis.push([a.at, a.word, ak.join("|"), bk.join("|"), missing.join(","), b.note].join("\t"));
  }
  const res = {
    words: A.length,
    wordsCompared,
    stepZeroWordsLeftOut: varWords,
    missingInB: missingB,
    componentsA: comps,
    componentsAgreeing: agree,
    agreement: +(agree / comps).toFixed(4),
    wholeWordSame: wholeSame,
    wholeWordAgreement: +(wholeSame / wordsCompared).toFixed(4),
    disagreements: dis.length - 1,
  };
  out("rounds/c-compare/agreement.json", JSON.stringify(res, null, 1) + "\n");
  out("rounds/c-compare/disagreements.tsv", dis.join("\n") + "\n");
  console.log(res);
}

/* ---------------------------------------------------------------- merge: final tags, ids, dictionary entries */

export type Comp = { lemma: string; dcs: number; id: string };
export type Final = { at: string; word: string; comps: Comp[]; note: string };
/** src: "DCS" = gloss and def from DCS; "DCSVA" = lemma and def from DCS, short gloss rewritten by AI after the check; "VA" = all AI. */
export type Entry = { lemma: string; translit: string; gloss: string; def?: string; src: "DCS" | "DCSVA" | "VA"; dcs?: number };
const LEX = rel("data", "lexicon", "sanskrit-va.json");
/** Gloss-fix files, in the order applied (a later round wins). */
const GLOSS_FIX_FILES = [
  "f-check-rulings/gloss-fixes.tsv",
  "h-gloss-pass/gloss-fixes.tsv",
  "j-ai-gloss-recheck/j0-fixes-from-round-i.tsv",
  "j-ai-gloss-recheck/gloss-fixes.tsv",
];

/** English meanings from a DCS dictionary line: German items and broken characters dropped. */
function englishMeanings(m: string, max: number) {
  // German glosses DCS mixes in (its dictionary is partly German), editorial notes, and DCS's own markers
  const GERMAN =
    /[äöüßÄÖÜ\uFFFC]|^(gleich\w*|und|der|die|das|ein|eine|einer|einem|seinen|etwas|irgend\w*|von|zu|mit|nicht|sich|danach|dement\w*|auch|auf|eh bien|fein)\b|\b(trotzen|weiden|aufsteigen|austeilen|suchen|Kuh|Rauch|Anschuldigung|Lebensunterhalt)\b|^\(?Vergleichs|^[A-ZÄÖÜ]\w*(ung|keit|heit)$|lich$/;
  return m
    .split(";")
    .map((x) => x.trim().replace(/^\[ibc\.\]\s*/, ""))
    .filter((x) => x && !GERMAN.test(x) && !/^\[(gramm|alchemy)/.test(x) && !/[\uFF00-\uFFFF]/.test(x) && !/[ā-ṣ]{0,}\b(karnā)\b/.test(x))
    .slice(0, max);
}

export function readRulings(): Map<string, string[]> {
  const f = path.join(WB, "rounds", "d-rulings", "rulings.tsv");
  const m = new Map<string, string[]>();
  if (!existsSync(f)) return m;
  for (const l of readFileSync(f, "utf8").replace(/\r/g, "").split("\n").slice(1)) {
    if (!l || l.startsWith("#")) continue;
    const [at, , comps] = l.split("\t");
    m.set(at, comps.split("|").map((x) => x.trim()).filter(Boolean));
  }
  return m;
}
/** Later rulings from the full check (rounds/f-check-rulings/applied.tsv: at, components): applied after the first ones. */
function readCheckFixes(): Map<string, string[]> {
  const f = path.join(WB, "rounds", "f-check-rulings", "applied.tsv");
  const m = new Map<string, string[]>();
  if (!existsSync(f)) return m;
  for (const l of readFileSync(f, "utf8").replace(/\r/g, "").split("\n").slice(1)) {
    if (!l || l.startsWith("#")) continue;
    const [at, comps] = l.split("\t");
    m.set(at, comps.split("|").map((x) => x.trim()).filter(Boolean));
  }
  return m;
}

function merge() {
  const { ws, byWord, sents } = passA();
  const rulings = readRulings();
  const fixes = readCheckFixes();
  // DCS ids for lemma spellings: those used in this chapter first, then the whole DCS dictionary
  const used = new Map<string, number>();
  const semByDcs = new Map<number, Map<number, number>>();
  for (const s of sents)
    for (const t of s.toks) {
      if (!used.has(lemmaKey(t.lemma))) used.set(lemmaKey(t.lemma), t.lemmaId);
      const m = semByDcs.get(t.lemmaId) ?? semByDcs.set(t.lemmaId, new Map()).get(t.lemmaId)!;
      for (const x of t.sem) m.set(x, (m.get(x) ?? 0) + 1);
    }
  const dict = dictionary();
  // a ruled lemma not used by DCS in this chapter: its dictionary entry, never a "[gramm.]" stub; among homographs a
  // pronoun, indeclinable or verb first (the rulings changed pronouns, particles and roots), then the lowest id
  const byWordKey = new Map<string, number>();
  const rank = (e: { grammar: string }) => (/^(pron|ind)$|P\.|Ā\./.test(e.grammar) ? 0 : 1);
  for (const [id, e] of dict) {
    if (/^\[gramm\.\]/.test(e.meanings)) continue;
    const k = lemmaKey(e.word);
    const had = byWordKey.get(k);
    if (had === undefined || rank(e) < rank(dict.get(had)!)) byWordKey.set(k, id);
  }
  // short meanings written by AI (Claude) where DCS has none in English (va-glosses.tsv: translit, gloss)
  const vaGloss = new Map<string, string>();
  const vf = path.join(WB, "va-glosses.tsv");
  if (existsSync(vf)) for (const l of readFileSync(vf, "utf8").replace(/\r/g, "").split("\n").slice(1)) if (l) vaGloss.set(l.split("\t")[0], l.split("\t")[1]);
  const old: Record<string, Entry> = existsSync(LEX) ? JSON.parse(readFileSync(LEX, "utf8")) : {};
  const idOf = new Map<string, string>(); // "dcs:123" or "va:lemma" -> VA-SAN id
  for (const [id, e] of Object.entries(old)) idOf.set(e.dcs ? `dcs:${e.dcs}` : `va:${lemmaKey(e.translit)}`, id);
  let next = Math.max(0, ...Object.keys(old).map((k) => Number(k.slice(6)))) + 1;
  const lex: Record<string, Entry> = {};
  const finals: Final[] = [];
  const allSem = new Set<number>();
  for (const m of semByDcs.values()) for (const k of m.keys()) allSem.add(k);
  const sense = senses(allSem);
  for (const w of ws) {
    const fromA = (byWord.get(w.at) ?? []).map((m) => ({ lemma: m.tok.lemma, dcs: m.tok.lemmaId }));
    const ruled = fixes.get(w.at) ?? rulings.get(w.at);
    const comps = ruled
      ? ruled.map((l) => {
          const a = fromA.find((x) => lemmaKey(x.lemma) === lemmaKey(l));
          return { lemma: l, dcs: a?.dcs ?? used.get(lemmaKey(l)) ?? byWordKey.get(lemmaKey(l)) ?? 0 };
        })
      : fromA;
    const out: Comp[] = [];
    for (const c of comps) {
      const key = c.dcs ? `dcs:${c.dcs}` : `va:${lemmaKey(c.lemma)}`;
      let id = idOf.get(key);
      if (!id) {
        id = `VA-SAN${String(next++).padStart(4, "0")}`;
        idOf.set(key, id);
      }
      if (!lex[id]) {
        const d = c.dcs ? dict.get(c.dcs) : undefined;
        const translit = d?.word ?? c.lemma;
        const sems = [...(semByDcs.get(c.dcs) ?? new Map<number, number>()).entries()].sort((a, b) => b[1] - a[1]);
        const gloss = [...new Set(sems.map(([k]) => sense.get(k)?.word?.replace(/\((a|p)\)$/, "").trim()).filter((x): x is string => !!x))].slice(0, 3).join("; ");
        const mean = d ? englishMeanings(d.meanings, 4) : [];
        const g = gloss || mean.slice(0, 2).join("; ");
        lex[id] =
          d && g
            ? { lemma: deva(translit), translit, gloss: g, ...(mean.length ? { def: mean.join("; ") } : {}), src: "DCS", dcs: c.dcs }
            : { lemma: deva(translit), translit, gloss: vaGloss.get(translit) ?? "", src: "VA", ...(c.dcs ? { dcs: c.dcs } : {}) };
      }
      out.push({ lemma: lex[id].translit, dcs: c.dcs, id });
    }
    const note = !out.length ? "skip: no lemma" : ruled ? (fixes.has(w.at) ? "check ruling" : "ruling") : "";
    finals.push({ at: w.at, word: w.w, comps: out, note });
  }
  // gloss fixes, by id: the id of the member with that spelling in the word at that place (never by spelling alone:
  // homographs such as yat "as often" and yat "strive" share a spelling). Files: rounds/f-check-rulings/gloss-fixes.tsv
  // and later rounds' gloss-fixes.tsv (translit, gloss, at, ...), applied in order; METHOD-CHANGES 5.
  const byAt = new Map(finals.map((f) => [f.at, f]));
  for (const gf of GLOSS_FIX_FILES.map((f) => path.join(WB, "rounds", f)))
    if (existsSync(gf))
      for (const l of readFileSync(gf, "utf8").replace(/\r/g, "").split("\n").slice(1)) {
        const [tr, g, at] = l.split("\t");
        if (!tr || !g) continue;
        const hits = (byAt.get(at)?.comps ?? []).filter((c) => c.lemma === tr);
        const ids = [...new Set(hits.map((c) => c.id))];
        if (ids.length !== 1) throw new Error(`gloss fix for ${tr} at ${at}: ${ids.length} matching members`);
        const e = lex[ids[0]];
        e.gloss = g;
        e.src = e.src === "VA" ? "VA" : "DCSVA";
      }
  // longer-meaning items a round h ruling dropped (rounds/h-gloss-pass/def-drops.tsv: id, item), by id
  const dd = path.join(WB, "rounds", "h-gloss-pass", "def-drops.tsv");
  if (existsSync(dd))
    for (const l of readFileSync(dd, "utf8").replace(/\r/g, "").split("\n").slice(1)) {
      const [id, item] = l.split("\t");
      const e = id && lex[id];
      if (!e || !e.def) continue;
      const left = e.def.split(";").map((x) => x.trim()).filter((x) => x && x !== item);
      if (left.length) e.def = left.join("; ");
      else delete e.def;
    }
  // ids are never dropped once given: keep old entries no word uses now
  for (const [id, e] of Object.entries(old)) if (!lex[id]) lex[id] = e;
  const sorted = Object.fromEntries(Object.entries(lex).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(LEX, "{\n" + Object.entries(sorted).map(([k, e]) => `${JSON.stringify(k)}:${JSON.stringify(e)}`).join(",\n") + "\n}\n");
  const rows = ["at\tword\tcomponents\tnote", ...finals.map((f) => [f.at, f.word, f.comps.map((c) => `${c.lemma}=${c.id}`).join("|"), f.note].join("\t"))];
  out("current/gita-2.tsv", rows.join("\n") + "\n");
  const noGloss = Object.entries(lex).filter(([, e]) => !e.gloss).map(([k, e]) => `${k} ${e.translit}`);
  console.log(`merge: ${finals.length} words, ${finals.filter((f) => !f.comps.length).length} skipped, ${Object.keys(lex).length} ids (${Object.values(lex).filter((e) => e.src === "VA").length} without a DCS entry); no gloss: ${noGloss.join(", ") || "none"}`);
}

export function readFinal(): { rows: Final[]; lex: Record<string, Entry> } {
  const lex: Record<string, Entry> = JSON.parse(readFileSync(LEX, "utf8"));
  const rows = readTags(path.join(WB, "current", "gita-2.tsv")).map((r) => ({
    at: r.at,
    word: r.word,
    note: r.note,
    comps: r.comps.map((c) => {
      const [lemma, id] = c.split("=");
      return { lemma, id, dcs: lex[id]?.dcs ?? 0 };
    }),
  }));
  return { rows, lex };
}

/* ---------------------------------------------------------------- the full check: plants, packet, score */

type Shown = { lemma: string; gloss: string }[];
const shortG = (e: Entry | undefined): string => (e?.gloss || e?.def || "").split(";").slice(0, 2).join(";").trim();

function plantAndPacket(keyFile: string) {
  const { rows, lex } = readFinal();
  const key = JSON.parse(readFileSync(keyFile, "utf8")) as { plants: { n: number; at: string; kind: string }[] };
  const shown = new Map<string, Shown>(rows.map((r) => [r.at, r.comps.map((c) => ({ lemma: c.lemma, gloss: shortG(lex[c.id]) }))]));
  const order = rows.map((r) => r.at);
  const verseOf = (at: string) => at.split(":")[0];
  const realised: { n: number; at: string; kind: string; also?: string; before: string; after: string }[] = [];
  const fmt = (s: Shown) => s.map((c) => `${c.lemma} = ${c.gloss}`).join(" | ");
  for (const p of key.plants) {
    const cur = shown.get(p.at)!;
    const before = fmt(cur);
    let kind = p.kind;
    if (kind === "drop" && cur.length < 2) kind = "lemma";
    const i = order.indexOf(p.at);
    const sameVerse = (j: number) => order[j] && verseOf(order[j]) === verseOf(p.at);
    let also: string | undefined;
    if (kind === "lemma") {
      const pick = [i + 1, i + 2, i + 3, i - 1, i - 2, i - 3].find((j) => sameVerse(j) && shown.get(order[j])![0].lemma !== cur[0].lemma);
      const src = pick !== undefined ? shown.get(order[pick])![0] : { lemma: "gam", gloss: "go" };
      cur[0] = { ...src };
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
  const en = new Map<string, string>(
    (JSON.parse(readFileSync(rel("data", "texts", "gita", "besant", "gita", "2.json"), "utf8")).verses as { v: string; t: string }[]).map((v) => [v.v, v.t]),
  );
  const lines: string[] = [];
  for (const v of verses()) {
    lines.push(`## 2:${v.v}`, `Devanagari: ${v.t}`, `IAST: ${iast(v.t)}`, `Besant (English, for sense only): ${en.get(v.v) ?? ""}`);
    for (const w of words(v.t)) {
      const at = `${v.v}:${w.i}`;
      lines.push(`${at}\t${w.w}\t${iast(w.w)}\t${fmt(shown.get(at) ?? [])}`);
    }
    lines.push("");
  }
  out("rounds/e-check/packet.txt", lines.join("\n"));
  writeFileSync(path.join(path.dirname(keyFile), "realised.json"), JSON.stringify(realised, null, 1) + "\n");
  console.log(`packet: ${rows.length} words, ${realised.length} plants realised (kept beside the key, outside the repo)`);
}

function score(keyDir: string) {
  const realised = JSON.parse(readFileSync(path.join(keyDir, "realised.json"), "utf8")) as { n: number; at: string; kind: string; also?: string }[];
  const finds = readFileSync(path.join(WB, "rounds", "e-check", "findings.tsv"), "utf8")
    .replace(/\r/g, "")
    .split("\n")
    .slice(1)
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => l.split("\t"));
  const flagged = new Set(finds.map((f) => f[0]));
  const plantAt = new Set(realised.flatMap((p) => [p.at, p.also].filter(Boolean) as string[]));
  const caught = realised.filter((p) => flagged.has(p.at) || (p.also && flagged.has(p.also)));
  const real = finds.filter((f) => !plantAt.has(f[0]));
  out("rounds/e-check/score.json", JSON.stringify({ plants: realised.length, caught: caught.length, missed: realised.filter((p) => !caught.includes(p)).map((p) => `${p.n} ${p.at} ${p.kind}`), findings: finds.length, realFindings: real.length }, null, 1) + "\n");
  out("rounds/f-check-rulings/candidates.tsv", ["at\tproblem\tsuggested", ...real.map((f) => f.slice(0, 3).join("\t"))].join("\n") + "\n");
  console.log(`score: caught ${caught.length} of ${realised.length}; ${real.length} real findings -> rounds/f-check-rulings/candidates.tsv`);
}

/** The check ruler's yes rulings -> applied.tsv (lemma fixes, read by merge) and gloss-fixes.tsv. */
function applyCheck() {
  const dir = path.join(WB, "rounds", "f-check-rulings");
  const lines = readFileSync(path.join(dir, "rulings.tsv"), "utf8").replace(/\r/g, "").split("\n").slice(1).filter((l) => l && !l.startsWith("#"));
  const lem = ["at\tcomponents\treason"], gl = ["translit\tgloss\tat\treason"];
  for (const l of lines) {
    const [at, decision, kind, fix, reason] = l.split("\t");
    if (decision.trim().toLowerCase() !== "yes") continue;
    if (kind === "lemma") lem.push([at, fix.split("|").map((x) => x.trim()).join("|"), reason].join("\t"));
    else if (kind === "gloss") {
      const m = /^\s*([^=]+?)\s*=\s*(.+)$/.exec(fix);
      if (!m) throw new Error(`gloss fix not "lemma = gloss": ${l}`);
      if (!gl.some((x) => x.startsWith(`${m[1]}\t`))) gl.push([m[1], m[2].trim(), at, reason].join("\t"));
    }
  }
  writeFileSync(path.join(dir, "applied.tsv"), lem.join("\n") + "\n");
  writeFileSync(path.join(dir, "gloss-fixes.tsv"), gl.join("\n") + "\n");
  console.log(`apply-check: ${lem.length - 1} lemma fixes, ${gl.length - 1} gloss fixes`);
}

/** Round h: every dictionary entry in use, with its places in the chapter, for a gloss pass over all of them. */
function glossPacket() {
  const { rows, lex } = readFinal();
  const places = new Map<string, string[]>();
  for (const r of rows) for (const c of r.comps) (places.get(c.id) ?? places.set(c.id, []).get(c.id)!).push(`${r.at} ${r.word}`);
  const lines: string[] = [];
  for (const id of [...places.keys()].sort()) {
    const e = lex[id];
    const def = (e.def ?? "").split(";").map((x) => x.trim()).filter(Boolean);
    lines.push(
      `## ${id}  ${e.translit}  ${e.lemma}  (src ${e.src})`,
      `gloss: ${e.gloss}`,
      ...def.map((d, i) => `def ${i + 1}: ${d}`),
      `places: ${[...new Set(places.get(id))].join(" ; ")}`,
      "",
    );
  }
  out("rounds/h-gloss-pass/packet.txt", lines.join("\n"));
  console.log(`gloss packet: ${places.size} entries`);
}

/** Round h's rulings -> gloss-fixes.tsv (by the entry's first place, so merge resolves the id) and def-drops.tsv. */
function applyGlossPass() {
  const dir = path.join(WB, "rounds", "h-gloss-pass");
  const packet = readFileSync(path.join(dir, "packet.txt"), "utf8").replace(/\r/g, "").split("\n## ").map((b) => b.replace(/^## /, ""));
  const info = new Map<string, { tr: string; defs: string[]; at: string }>();
  for (const b of packet) {
    const ls = b.split("\n");
    const [id, tr] = ls[0].trim().split(/\s+/);
    const defs = ls.filter((l) => /^def \d+: /.test(l)).map((l) => l.replace(/^def \d+: /, ""));
    const at = (ls.find((l) => l.startsWith("places: ")) ?? "").replace("places: ", "").split(" ; ")[0].split(" ")[0];
    info.set(id, { tr, defs, at });
  }
  const gl = ["translit\tgloss\tat\treason"], dr = ["id\titem\treason"];
  for (const l of readFileSync(path.join(dir, "rulings.tsv"), "utf8").replace(/\r/g, "").split("\n").slice(1)) {
    if (!l || l.startsWith("#")) continue;
    const [id, decision, gloss, drop, reason] = l.split("\t");
    if (!["yes", "fix", "add"].includes((decision ?? "").trim())) continue;
    const e = info.get(id.trim());
    if (!e) throw new Error(`round h ruling for unknown id ${id}`);
    if (gloss?.trim()) gl.push([e.tr, gloss.trim(), e.at, reason ?? ""].join("\t"));
    for (const n of (drop ?? "").split(",").map((x) => Number(x.trim())).filter(Boolean)) {
      const item = e.defs[n - 1];
      if (item) dr.push([id.trim(), item, reason ?? ""].join("\t"));
    }
  }
  writeFileSync(path.join(dir, "gloss-fixes.tsv"), gl.join("\n") + "\n");
  writeFileSync(path.join(dir, "def-drops.tsv"), dr.join("\n") + "\n");
  console.log(`apply-gloss-pass: ${gl.length - 1} gloss fixes, ${dr.length - 1} dropped def items`);
}

/* ---------------------------------------------------------------- the Monier-Williams sample */

function sample() {
  const bar = JSON.parse(readFileSync(path.join(WB, "passbar.json"), "utf8"));
  const { rows, lex } = readFinal();
  const tagged = rows.filter((r) => r.comps.length);
  const r = rng(bar.dictionarySample.seed);
  const pool = [...tagged];
  const items: string[] = ["n\tat\tword\tcomponent\tlemma_iast\tlemma_devanagari\tour_meaning\tid"];
  for (let n = 1; n <= bar.dictionarySample.size && pool.length; n++) {
    const w = pool.splice(Math.floor(r() * pool.length), 1)[0];
    const k = Math.floor(r() * w.comps.length);
    const c = w.comps[k];
    const e = lex[c.id];
    items.push([n, w.at, w.word, `${k + 1} of ${w.comps.length}`, e.translit, e.lemma, [e.gloss, e.def].filter(Boolean).join(" / "), c.id].join("\t"));
  }
  out("rounds/g-mw-sample/items.tsv", items.join("\n") + "\n");
  console.log(`sample: ${items.length - 1} items`);
}

/** Round i: 30 entries whose short meaning was written by AI (src DCSVA or VA), drawn with a new seed. */
function sample2() {
  const SEED = "gita2-mw2-ai-glosses-2026-12-30";
  const { rows, lex } = readFinal();
  const places = new Map<string, string[]>();
  for (const r of rows) for (const c of r.comps) (places.get(c.id) ?? places.set(c.id, []).get(c.id)!).push(`${r.at} ${r.word}`);
  const pool = [...places.keys()].filter((id) => lex[id].src === "DCSVA" || lex[id].src === "VA").sort();
  const r = rng(SEED);
  const items = ["n\tid\tlemma_iast\tlemma_devanagari\tshort_meaning\tsrc\tplaces"];
  const left = [...pool];
  for (let n = 1; n <= 30 && left.length; n++) {
    const id = left.splice(Math.floor(r() * left.length), 1)[0];
    const e = lex[id];
    items.push([n, id, e.translit, e.lemma, e.gloss, e.src, [...new Set(places.get(id))].join(" ; ")].join("\t"));
  }
  out("rounds/i-mw-sample-2/items.tsv", items.join("\n") + "\n");
  out("rounds/i-mw-sample-2/draw.json", JSON.stringify({ seed: SEED, pool: pool.length, poolRule: "entries in use whose src is DCSVA or VA (short meaning written by AI)", drawnAt: new Date().toISOString(), lexiconSha256: sha256(readFileSync(LEX)), ids: items.slice(1).map((l) => l.split("\t")[1]) }, null, 1) + "\n");
  console.log(`sample2: ${items.length - 1} of ${pool.length}`);
}

/** Round k: 30 AI-written short meanings not drawn in round i, with a new seed (recorded in draw.json before judging). */
function sample3() {
  const SEED = "gita2-mw3-after-round-j-2026-12-30";
  const dir = path.join(WB, "rounds", "k-mw-sample-3");
  if (existsSync(path.join(dir, "draw.json"))) throw new Error("round k already drawn: never redraw");
  const { rows, lex } = readFinal();
  const before = new Set<string>(JSON.parse(readFileSync(path.join(WB, "rounds", "i-mw-sample-2", "draw.json"), "utf8")).ids);
  const places = new Map<string, string[]>();
  for (const r of rows) for (const c of r.comps) (places.get(c.id) ?? places.set(c.id, []).get(c.id)!).push(`${r.at} ${r.word}`);
  const pool = [...places.keys()].filter((id) => (lex[id].src === "DCSVA" || lex[id].src === "VA") && !before.has(id)).sort();
  const r = rng(SEED);
  const items = ["n\tid\tlemma_iast\tlemma_devanagari\tshort_meaning\tsrc\tplaces"];
  const left = [...pool];
  for (let n = 1; n <= 30 && left.length; n++) {
    const id = left.splice(Math.floor(r() * left.length), 1)[0];
    const e = lex[id];
    items.push([n, id, e.translit, e.lemma, e.gloss, e.src, [...new Set(places.get(id))].join(" ; ")].join("\t"));
  }
  out("rounds/k-mw-sample-3/items.tsv", items.join("\n") + "\n");
  out("rounds/k-mw-sample-3/draw.json", JSON.stringify({ seed: SEED, pool: pool.length, poolRule: "entries in use whose src is DCSVA or VA, not drawn in round i", drawnAt: new Date().toISOString(), lexiconSha256: sha256(readFileSync(LEX)), ids: items.slice(1).map((l) => l.split("\t")[1]) }, null, 1) + "\n");
  console.log(`sample3: ${items.length - 1} of ${pool.length}`);
}

/** Round j: every AI-written short meaning in use, in 3 batches, for a re-check against the MW 1899 scan. */
function jPackets() {
  const { rows, lex } = readFinal();
  const places = new Map<string, string[]>();
  for (const r of rows) for (const c of r.comps) (places.get(c.id) ?? places.set(c.id, []).get(c.id)!).push(`${r.at} ${r.word}`);
  const ids = [...places.keys()].filter((id) => lex[id].src === "DCSVA" || lex[id].src === "VA").sort();
  const n = 3, size = Math.ceil(ids.length / n);
  for (let b = 0; b < n; b++) {
    const lines = ["id\tlemma_iast\tlemma_devanagari\tshort_meaning\tlonger_meaning_dcs\tplaces"];
    for (const id of ids.slice(b * size, (b + 1) * size)) {
      const e = lex[id];
      lines.push([id, e.translit, e.lemma, e.gloss, e.def ?? "", [...new Set(places.get(id))].join(" ; ")].join("\t"));
    }
    out(`rounds/j-ai-gloss-recheck/batch-${b + 1}.tsv`, lines.join("\n") + "\n");
  }
  console.log(`j packets: ${ids.length} entries in ${n} batches`);
}

/** Round j's rulings (rulings.tsv: id, decision yes|no|fix, gloss, reason) -> gloss-fixes.tsv, keyed by the id's first place. */
function applyJ() {
  const dir = path.join(WB, "rounds", "j-ai-gloss-recheck");
  const { rows, lex } = readFinal();
  const first = new Map<string, string>();
  for (const r of rows) for (const c of r.comps) if (!first.has(c.id)) first.set(c.id, r.at);
  const gl = ["translit\tgloss\tat\treason"];
  for (const l of readFileSync(path.join(dir, "rulings.tsv"), "utf8").replace(/\r/g, "").split("\n").slice(1)) {
    if (!l || l.startsWith("#")) continue;
    const [id, decision, gloss, reason] = l.split("\t");
    if (!["yes", "fix"].includes((decision ?? "").trim()) || !gloss?.trim()) continue;
    const e = lex[id.trim()];
    if (!e) throw new Error(`round j ruling for unknown id ${id}`);
    gl.push([e.translit, gloss.trim(), first.get(id.trim()), reason ?? ""].join("\t"));
  }
  writeFileSync(path.join(dir, "gloss-fixes.tsv"), gl.join("\n") + "\n");
  console.log(`apply-j: ${gl.length - 1} gloss fixes`);
}

/* ---------------------------------------------------------------- the reader's tags */

function build() {
  const { rows } = readFinal();
  const tags: Record<string, [string, ...string[]][]> = {};
  for (const r of rows) {
    if (!r.comps.length) continue;
    const [v] = r.at.split(":");
    (tags[`${CHAPTER}:${v}`] ??= []).push([r.word, ...[...new Set(r.comps.map((c) => c.id))]]);
  }
  const dir = rel("data", "strongs", "sanskrit");
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "gita.json"), "{\n" + Object.entries(tags).map(([k, t]) => `${JSON.stringify(k)}:${JSON.stringify(t)}`).join(",\n") + "\n}\n");
  console.log(`build: data/strongs/sanskrit/gita.json, ${Object.keys(tags).length} verses`);
}

const cmd = process.argv[2];
if (cmd === "step0") step0();
else if (cmd === "pass-a") writePassA();
else if (cmd === "compare") compare();
else if (cmd === "merge") merge();
else if (cmd === "plant") plantAndPacket(path.join(os.homedir(), ".gita-word-plants", "gita-2", "key.json"));
else if (cmd === "score") score(path.join(os.homedir(), ".gita-word-plants", "gita-2"));
else if (cmd === "sample") sample();
else if (cmd === "sample2") sample2();
else if (cmd === "sample3") sample3();
else if (cmd === "j-packets") jPackets();
else if (cmd === "apply-j") applyJ();
else if (cmd === "apply-check") applyCheck();
else if (cmd === "gloss-packet") glossPacket();
else if (cmd === "apply-gloss-pass") applyGlossPass();
else if (cmd === "build") build();
else if (cmd === "debug") {
  const { byWord } = passA();
  for (const at of process.argv.slice(3)) console.log(at, (byWord.get(at) ?? []).map((m) => `${m.tok.uns}(${m.tok.lemma}) c=${m.cost} ${m.ops}`).join(" | "));
} else if (!cmd || !existsSync(WB)) console.log("usage: run.mts step0|pass-a|compare|debug <at>");
else console.log("unknown step", cmd, iast(""), verses().length, words("").length);
