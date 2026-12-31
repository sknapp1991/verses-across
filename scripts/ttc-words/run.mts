/**
 * Character numbers for the Tao Te Ching: every step of workbench/ttc-word-numbers/ (README "How it was done").
 *   npx tsx scripts/ttc-words/run.mts freeze     draw the plants (key kept outside the repo), hash the frozen files
 *   npx tsx scripts/ttc-words/run.mts step0      our text against Wang Bi's (data/raw/ttc/wangbi-wikisource.txt)
 *   npx tsx scripts/ttc-words/run.mts build      current/ttc.tsv, data/strongs/ttc-zh/ttc.json, data/lexicon/kangxi-ttc.json
 *   npx tsx scripts/ttc-words/run.mts packets    rounds/a-kangxi-scan/items.tsv and rounds/b-fit/packet.md (plants inside)
 *   npx tsx scripts/ttc-words/run.mts score      score both rounds against the key, publish the key, write RESULTS.json
 *   npx tsx scripts/ttc-words/run.mts score-c    score round c (the recheck of round a's 13 thin answers) into RESULTS.json
 * Light: reads a few MB of text, no network (step0 reads a file fetched beforehand).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { allUnits, at, CHAPTERS, draw, headingUnits, kxId, kxParts, leggeFile, meaning, readings, rel, rng, sha256, textHash, units, verses, WB, type Unit } from "./lib.mjs";

const bar = JSON.parse(readFileSync(path.join(WB, "passbar.json"), "utf8"));
const KEY_DIR = path.join(os.homedir(), ".ttc-word-plants");
const KEY = path.join(KEY_DIR, "key.json");
const w = (f: string, body: string) => {
  mkdirSync(path.dirname(f), { recursive: true });
  writeFileSync(f, body);
};
const tsv = (rows: (string | number)[][]) => rows.map((r) => r.join("\t")).join("\n") + "\n";
const readTsv = (f: string) =>
  readFileSync(f, "utf8")
    .replace(/\r/g, "")
    .split("\n")
    .slice(1)
    .filter((l) => l.trim() && !l.startsWith("#"))
    .map((l) => l.split("\t"));

/* ---------------------------------------------------------------- the numbered places (the rules in FORMAT.md) */

type Place = Unit & { id: string | null; skip: string };
function places(): Place[] {
  const out: Place[] = [];
  for (let ch = 1; ch <= CHAPTERS; ch++) {
    const head = headingUnits(ch);
    for (const u of units(ch)) out.push(head.has(u.i) ? { ...u, id: null, skip: "skip: heading" } : { ...u, id: kxId(u.c), skip: "" });
  }
  return out;
}
const numbered = () => places().filter((p) => p.id);
/** Distinct ids of real positions (final digit 0), sorted: the pool of the scan check. */
const realIds = () => [...new Set(numbered().map((p) => p.id!))].filter((id) => !kxParts(id).virtual).sort();
const charOf = () => new Map(numbered().map((p) => [p.id!, p.c]));

/** The 30 (or n) ids of the scan sample and the plants' ids, by the frozen seeds. */
function scanDraw() {
  const pool = realIds();
  const sample = draw(pool, bar.kangxiScan.size, bar.kangxiScan.seed);
  const rest = pool.filter((id) => !sample.includes(id));
  const plants = draw(rest, bar.kangxiScan.plants.count, bar.kangxiScan.plants.seed);
  return { sample, plants };
}
/** Places shuffled by a seed, the first place of each new character, until n. */
function onePerChar(list: Place[], n: number, seed: string, not = new Set<string>()): Place[] {
  const out: Place[] = [];
  const seen = new Set(not);
  for (const p of draw(list, list.length, seed)) {
    if (seen.has(p.c)) continue;
    seen.add(p.c);
    out.push(p);
    if (out.length === n) break;
  }
  return out;
}
function fitDraw() {
  const all = numbered();
  const sample = onePerChar(all, bar.fitCheck.size, bar.fitCheck.seed);
  const plants = onePerChar(
    all.filter((p) => meaning(p.c)),
    bar.fitCheck.plants.count,
    bar.fitCheck.plants.seed,
    new Set(sample.map((p) => p.c)),
  );
  return { sample, plants };
}
const words = (s: string) => new Set(s.toLowerCase().match(/[a-z]+/g) ?? []);

/* ---------------------------------------------------------------- freeze */

function freeze() {
  if (existsSync(KEY)) {
    console.log(`key exists (not redrawn): ${KEY}\nsha256 ${sha256(readFileSync(KEY))}`);
  } else {
    const { sample, plants } = scanDraw();
    const r = rng(`${bar.kangxiScan.plants.seed}/offsets`);
    const scanPlants = plants.map((id) => {
      const { page } = kxParts(id);
      let off = (5 + Math.floor(r() * 36)) * (r() < 0.5 ? -1 : 1);
      if (page + off < 1 || page + off > 1631) off = -off;
      return { id, char: charOf().get(id), truePage: page, shownPage: page + off };
    });
    const scanOrder = draw([...sample, ...plants], sample.length + plants.length, `${bar.kangxiScan.seed}/order`);

    const fit = fitDraw();
    const chars = [...new Set(numbered().map((p) => p.c))].filter((c) => meaning(c));
    const fr = rng(`${bar.fitCheck.plants.seed}/meanings`);
    const fitPlants = fit.plants.map((p) => {
      const mine = words(meaning(p.c));
      for (let tries = 0; tries < 1000; tries++) {
        const other = chars[Math.floor(fr() * chars.length)];
        if (other === p.c) continue;
        const theirs = words(meaning(other));
        if ([...theirs].some((x) => mine.has(x))) continue;
        return { at: at(p), char: p.c, trueMeaning: meaning(p.c), shownFrom: other, shownMeaning: meaning(other) };
      }
      throw new Error(`no replacement meaning for ${p.c}`);
    });
    const fitOrder = draw([...fit.sample, ...fit.plants].map(at), fit.sample.length + fit.plants.length, `${bar.fitCheck.seed}/order`);
    const key = {
      about:
        "Tao Te Ching character numbers: the planted errors of both checks, and the order the items were shown in. Drawn at the freeze by scripts/ttc-words/run.mts freeze from the seeds in passbar.json; kept outside the repo until both checks were scored.",
      drawnAt: new Date().toISOString(),
      kangxiScan: { order: scanOrder, plants: scanPlants },
      fitCheck: { order: fitOrder, plants: fitPlants },
    };
    mkdirSync(KEY_DIR, { recursive: true });
    const body = JSON.stringify(key, null, 1) + "\n";
    writeFileSync(KEY, body);
    w(path.join(WB, "plants", "key.sha256"), `${sha256(body)}  key.json (kept outside the repo until both checks are scored)\n`);
    console.log(`wrote ${KEY}`);
  }
  const files = ["README.md", "FORMAT.md", "passbar.json", "SOURCES.md", "plants/key.sha256"];
  const lines = files.map((f) => `${sha256(readFileSync(path.join(WB, f)))} *${f}`);
  w(path.join(WB, "freeze.sha256"), `${lines.join("\n")}\n# taken ${new Date().toISOString().replace(/\.\d+Z$/, "Z")}, before any tags were built\n`);
  console.log(`froze ${files.length} files; text ${textHash()}`);
}

/* ---------------------------------------------------------------- step 0 */

const CN = "一二三四五六七八九";
const cnNum = (s: string) => {
  const t = s.indexOf("十");
  if (t < 0) return CN.indexOf(s) + 1;
  return (t === 0 ? 1 : CN.indexOf(s[0]) + 1) * 10 + (t < s.length - 1 ? CN.indexOf(s[t + 1]) + 1 : 0);
};
/** Wang Bi's text by chapter, Han characters only (commentary lines, headings and templates left out). */
function wangbi(): Map<number, string> {
  const raw = readFileSync(rel("data", "raw", "ttc", "wangbi-wikisource.txt"), "utf8").replace(/\r/g, "");
  const body = raw.slice(0, raw.indexOf("\n=跋"));
  const out = new Map<number, string>();
  for (const m of body.matchAll(/^==([一二三四五六七八九十]+)章==\n([\s\S]*?)(?=^==?[^=]|$(?![\s\S]))/gm)) {
    const text = m[2]
      .split("\n")
      .filter((l) => l && !l.startsWith(":") && !l.startsWith("{{") && !l.startsWith("="))
      .join("")
      .replace(/<ref[\s\S]*?<\/ref>|<ref[^>]*\/>|\{\{[^}]*\}\}/g, "");
    out.set(cnNum(m[1]), [...text].filter((c) => /\p{Script=Han}/u.test(c)).join(""));
  }
  return out;
}
/** Character diff (LCS): runs of [ours, theirs] that differ, with the index in ours where each starts. */
function diff(a: string[], b: string[]): { i: number; ours: string; theirs: string }[] {
  const n = a.length, m = b.length;
  const L = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: { i: number; ours: string; theirs: string }[] = [];
  let i = 0, j = 0, cur: { i: number; ours: string; theirs: string } | null = null;
  const flush = () => cur && (out.push(cur), (cur = null));
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) {
      flush();
      i++, j++;
    } else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) {
      cur ??= { i, ours: "", theirs: "" };
      cur.theirs += b[j++];
    } else {
      cur ??= { i, ours: "", theirs: "" };
      cur.ours += a[i++];
    }
  }
  flush();
  return out;
}
function step0() {
  const wb = wangbi();
  const rows: (string | number)[][] = [["ch", "at", "ours", "wangbi", "kind"]];
  let same = 0, total = 0;
  for (let ch = 1; ch <= CHAPTERS; ch++) {
    const head = headingUnits(ch);
    const ours = units(ch).filter((u) => !head.has(u.i));
    const theirs = [...(wb.get(ch) ?? "")];
    if (!theirs.length) rows.push([ch, "", "", "", "missing in the Wikisource text"]);
    const d = diff(ours.map((u) => u.c), theirs);
    total += ours.length;
    same += ours.length - d.reduce((n, x) => n + [...x.ours].length, 0);
    for (const x of d) {
      const kind = !x.ours ? "missing in ours" : !x.theirs ? "extra in ours" : [...x.ours].length === 1 && [...x.theirs].length === 1 ? "one character differs" : "wording differs";
      rows.push([ch, x.i < ours.length ? `${ch}:1:${ours[x.i].i}` : `${ch}:1:end`, x.ours, x.theirs, kind]);
    }
    if (head.size) rows.push([ch, `${ch}:1:${[...head][0]}`, units(ch).filter((u) => head.has(u.i)).map((u) => u.c).join(""), "", "heading: not Laozi's text (skipped)"]);
  }
  w(path.join(WB, "step0", "differences.tsv"), tsv(rows));
  const summary = {
    compared: "our text (Han characters, the ch. 37 heading left out) against Wang Bi's text on Wikisource (commentary left out)",
    wangbiFile: "data/raw/ttc/wangbi-wikisource.txt",
    wangbiSha256: sha256(readFileSync(rel("data", "raw", "ttc", "wangbi-wikisource.txt"))),
    chaptersFound: wb.size,
    ourCharacters: total,
    ourCharactersMatched: same,
    differences: rows.filter((r) => r[4] !== "kind" && !String(r[4]).startsWith("heading")).length,
    headingRows: rows.filter((r) => String(r[4]).startsWith("heading")).length,
  };
  w(path.join(WB, "step0", "summary.json"), JSON.stringify(summary, null, 1) + "\n");
  console.log(summary);
}

/* ---------------------------------------------------------------- build */

function build() {
  const ps = places();
  const rows: (string | number)[][] = [["at", "char", "id", "note"]];
  const tags: Record<string, [string, string][]> = {};
  const count = new Map<string, number>();
  const byId = new Map<string, string>();
  for (const p of ps) {
    rows.push([at(p), p.c, p.id ?? "", p.id ? (kxParts(p.id).virtual ? "virtual position" : "") : p.skip || "skip: no kKangXi"]);
    if (!p.id) continue;
    const prev = byId.get(p.id);
    if (prev && prev !== p.c) throw new Error(`${p.id} is both ${prev} and ${p.c}`);
    byId.set(p.id, p.c);
    (tags[`${p.ch}:${p.v}`] ??= []).push([p.c, p.id]);
    count.set(p.id, (count.get(p.id) ?? 0) + 1);
  }
  w(path.join(WB, "current", "ttc.tsv"), tsv(rows));
  w(rel("data", "strongs", "ttc-zh", "ttc.json"), "{\n" + Object.entries(tags).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n") + "\n}\n");
  const lex: Record<string, { lemma: string; translit: string; gloss: string; src: "UNIHAN"; count: number }> = {};
  for (const id of [...byId.keys()].sort()) {
    const c = byId.get(id)!;
    lex[id] = { lemma: c, translit: readings(c).join(", "), gloss: meaning(c), src: "UNIHAN", count: count.get(id)! };
  }
  w(rel("data", "lexicon", "kangxi-ttc.json"), JSON.stringify(lex, null, 1) + "\n");
  const skipped = ps.filter((p) => !p.id).length;
  console.log(`${ps.length} Han characters, ${ps.length - skipped} numbered, ${skipped} skipped; ${byId.size} ids (${[...byId.keys()].filter((id) => kxParts(id).virtual).length} virtual); ${Object.values(lex).filter((e) => !e.gloss).length} without a Unihan meaning`);
}

/* ---------------------------------------------------------------- packets */

function packets() {
  const key = JSON.parse(readFileSync(KEY, "utf8"));
  const chars = charOf();
  // a: the scan check, what the reader sees (no answers, no hint which are plants)
  const shown = new Map<string, number>(key.kangxiScan.plants.map((p: { id: string; shownPage: number }) => [p.id, p.shownPage]));
  const a: (string | number)[][] = [["n", "char", "page", "scan"]];
  key.kangxiScan.order.forEach((id: string, i: number) => {
    const page = shown.get(id) ?? kxParts(id).page;
    a.push([i + 1, chars.get(id)!, page, `https://www.kangxizidian.com/kangxi/${String(page).padStart(4, "0")}.gif`]);
  });
  w(path.join(WB, "rounds", "a-kangxi-scan", "items.tsv"), tsv(a));
  // b: the fit check
  const byAt = new Map(numbered().map((p) => [at(p), p]));
  const planted = new Map<string, string>(key.fitCheck.plants.map((p: { at: string; shownMeaning: string }) => [p.at, p.shownMeaning]));
  const out: string[] = ["# Fit check packet", "", "Each item: a chapter, the character in 【 】 at its place, the readings and the meanings the card shows.", ""];
  const usedCh = new Set<number>();
  key.fitCheck.order.forEach((k: string, i: number) => {
    const p = byAt.get(k)!;
    usedCh.add(p.ch);
    const t = verses(p.ch).find((v) => v.v === p.v)!.t;
    const marked = t.slice(0, p.s) + "【" + p.c + "】" + t.slice(p.s + p.c.length);
    out.push(`## Item ${i + 1}`, "", `- Chapter ${p.ch}: ${marked}`, `- Character: ${p.c}`, `- Readings shown: ${readings(p.c).join(", ") || "(none)"}`, `- Meanings shown: ${planted.get(k) ?? (meaning(p.c) || "(none)")}`, "");
  });
  out.push("# Legge's English (1891), for the chapters above", "");
  for (const ch of [...usedCh].sort((x, y) => x - y)) {
    const en = (JSON.parse(readFileSync(leggeFile(ch), "utf8")).verses as { v: string; t: string }[]).map((v) => `${v.v}. ${v.t}`).join(" ");
    out.push(`## Chapter ${ch}`, "", en, "");
  }
  w(path.join(WB, "rounds", "b-fit", "packet.md"), out.join("\n"));
  console.log(`items.tsv: ${a.length - 1} items; packet.md: ${key.fitCheck.order.length} items, ${usedCh.size} chapters`);
}

/* ---------------------------------------------------------------- score */

function score() {
  const keyBody = readFileSync(KEY, "utf8");
  const frozenKey = readFileSync(path.join(WB, "plants", "key.sha256"), "utf8").split(/\s/)[0];
  if (sha256(keyBody) !== frozenKey) throw new Error("the plants key does not match plants/key.sha256");
  const key = JSON.parse(keyBody);
  // a
  const aDir = path.join(WB, "rounds", "a-kangxi-scan");
  const items = readTsv(path.join(aDir, "items.tsv"));
  const ans = new Map(readTsv(path.join(aDir, "results.tsv")).map((r) => [r[0], r]));
  const plantIds = new Set(key.kangxiScan.plants.map((p: { id: string }) => p.id));
  const a = { real: 0, ok: 0, wrong: [] as string[], positionSame: 0, positionReported: 0, plants: 0, caught: 0, missed: [] as string[] };
  items.forEach((it, i) => {
    const id = key.kangxiScan.order[i] as string;
    const r = ans.get(it[0]);
    const onPage = (r?.[2] ?? "").trim().toLowerCase();
    if (plantIds.has(id)) {
      a.plants++;
      if (onPage === "no") a.caught++;
      else a.missed.push(`${it[0]} ${it[1]} p.${it[2]}: answered ${onPage || "nothing"}`);
    } else {
      a.real++;
      if (onPage === "yes") {
        a.ok++;
        const pos = Number((r?.[3] ?? "").trim());
        if (pos) {
          a.positionReported++;
          if (pos === kxParts(id).pos) a.positionSame++;
        }
      } else a.wrong.push(`${it[0]} ${it[1]} ${id}: answered ${onPage || "nothing"}`);
    }
  });
  const aPass = a.wrong.length <= bar.kangxiScan.maxWrong && a.caught >= bar.kangxiScan.plants.minCaught;
  w(path.join(aDir, "score.json"), JSON.stringify({ ...a, bar: { maxWrong: bar.kangxiScan.maxWrong, minCaught: bar.kangxiScan.plants.minCaught }, pass: aPass }, null, 1) + "\n");
  // b
  const bDir = path.join(WB, "rounds", "b-fit");
  const bAns = new Map(readTsv(path.join(bDir, "results.tsv")).map((r) => [r[0], r]));
  const plantAt = new Set(key.fitCheck.plants.map((p: { at: string }) => p.at));
  const b = { real: 0, yes: 0, partly: 0, no: [] as string[], readingNo: [] as string[], readingUnsure: 0, plants: 0, caught: 0, missed: [] as string[], unanswered: [] as string[] };
  key.fitCheck.order.forEach((k: string, i: number) => {
    const r = bAns.get(String(i + 1));
    const m = (r?.[1] ?? "").trim().toLowerCase();
    const rd = (r?.[2] ?? "").trim().toLowerCase();
    if (!r || !["yes", "partly", "no"].includes(m)) b.unanswered.push(`${i + 1}`);
    if (plantAt.has(k)) {
      b.plants++;
      if (m === "no") b.caught++;
      else b.missed.push(`${i + 1} ${k}: answered ${m || "nothing"}`);
      return;
    }
    b.real++;
    if (m === "yes") b.yes++;
    else if (m === "partly") b.partly++;
    else b.no.push(`${i + 1} ${k}: ${r?.[3] ?? ""}`);
    if (rd === "no") b.readingNo.push(`${i + 1} ${k}: ${r?.[3] ?? ""}`);
    else if (rd !== "yes") b.readingUnsure++;
  });
  const bPass = b.no.length <= bar.fitCheck.maxMeaningNo && b.readingNo.length <= bar.fitCheck.maxReadingNo && b.caught >= bar.fitCheck.plants.minCaught && !b.unanswered.length;
  w(path.join(bDir, "score.json"), JSON.stringify({ ...b, bar: { maxMeaningNo: bar.fitCheck.maxMeaningNo, maxReadingNo: bar.fitCheck.maxReadingNo, minCaught: bar.fitCheck.plants.minCaught }, pass: bPass }, null, 1) + "\n");
  // the key goes public once both are scored
  w(path.join(WB, "plants", "key.json"), keyBody);
  // coverage
  const ps = places();
  const skipped = ps.filter((p) => !p.id).length;
  const ids = new Map<string, Set<string>>();
  for (const p of ps) if (p.id) (ids.get(p.id) ?? ids.set(p.id, new Set()).get(p.id)!).add(p.c);
  const shared = [...ids].filter(([, cs]) => cs.size > 1).length;
  const cov = { characters: ps.length, numbered: ps.length - skipped, skipped, skippedShare: +(skipped / ps.length).toFixed(4), sharedIds: shared, pass: skipped / ps.length <= bar.coverage.maxSkippedShare && !shared && ps.every((p) => p.id || p.skip) };
  const passed = cov.pass && aPass && bPass;
  const prev = existsSync(path.join(WB, "RESULTS.json")) ? JSON.parse(readFileSync(path.join(WB, "RESULTS.json"), "utf8")) : {};
  const results = {
    text: "Tao Te Ching, all 81 chapters, our Chinese text (catalog ttc-zh)",
    date: new Date().toISOString().slice(0, 10),
    textSha256: textHash(),
    passed,
    coverage: cov,
    kangxiScan: { items: a.real, ok: a.ok, wrong: a.wrong.length, plantsCaught: a.caught, plants: a.plants, positionSameAsUnihan: `${a.positionSame} of ${a.positionReported} reported`, pass: aPass },
    fitCheck: { items: b.real, yes: b.yes, partly: b.partly, no: b.no.length, readingNo: b.readingNo.length, readingUnsure: b.readingUnsure, plantsCaught: b.caught, plants: b.plants, pass: bPass },
    readyToShip: prev.readyToShip ?? passed,
  };
  // round c (the recheck, scoreC) stands until it is re-scored: keep its block and its verdict
  if (prev.kangxiScan?.recheck) {
    (results.kangxiScan as Record<string, unknown>).recheck = prev.kangxiScan.recheck;
    results.kangxiScan.pass = results.kangxiScan.pass && !!prev.kangxiScan.recheck.pass;
    results.passed = results.passed && !!prev.kangxiScan.recheck.pass;
  }
  if (!results.passed) results.readyToShip = false;
  w(path.join(WB, "RESULTS.json"), JSON.stringify(results, null, 1) + "\n");
  console.log(JSON.stringify(results, null, 1));
}

/* ---------------------------------------------------------------- round c: the recheck of round a's 13 thin answers (FORMAT.md METHOD-CHANGES 1) */

function scoreC() {
  const cDir = path.join(WB, "rounds", "c-kangxi-recheck");
  const KEY_C = path.join(KEY_DIR, "recheck-key.json");
  const body = readFileSync(KEY_C, "utf8");
  if (sha256(body) !== readFileSync(path.join(cDir, "key.sha256"), "utf8").split(/\s/)[0]) throw new Error("recheck key does not match key.sha256");
  const key = JSON.parse(body) as { items: { n: number; orig: string; char: string; page: number; ctrl: boolean }[] };
  const ans = new Map(readTsv(path.join(cDir, "results.tsv")).map((r) => [r[0], r]));
  const thin = key.items.filter((x) => !x.ctrl);
  const ctrl = key.items.filter((x) => x.ctrl);
  const onPage = (n: number) => (ans.get(String(n))?.[2] ?? "").trim().toLowerCase();
  const thinWrong = thin.filter((x) => onPage(x.n) !== "yes").map((x) => `round a item ${x.orig} ${x.char} p.${x.page}: ${onPage(x.n) || "nothing"}`);
  const ctrlCaught = ctrl.filter((x) => onPage(x.n) === "no").length;
  // the 30 after the recheck: round a's other 17 answers stand
  const a = JSON.parse(readFileSync(path.join(WB, "rounds", "a-kangxi-scan", "score.json"), "utf8"));
  const thinOrig = new Set(thin.map((x) => x.orig));
  const aWrongOther = (a.wrong as string[]).filter((w) => !thinOrig.has(w.split(" ")[0]));
  const wrong = aWrongOther.length + thinWrong.length;
  const pass = wrong <= bar.kangxiScan.maxWrong;
  const score = { rechecked: thin.length, rechecksOk: thin.length - thinWrong.length, thinWrong, controls: ctrl.length, controlsCaught: ctrlCaught, wrongOf30AfterRecheck: wrong, bar: { maxWrong: bar.kangxiScan.maxWrong }, pass };
  w(path.join(cDir, "score.json"), JSON.stringify(score, null, 1) + "\n");
  w(path.join(cDir, "key.json"), body);
  const res = JSON.parse(readFileSync(path.join(WB, "RESULTS.json"), "utf8"));
  res.kangxiScan.recheck = { items: thin.length, ok: thin.length - thinWrong.length, controlsCaught: `${ctrlCaught} of ${ctrl.length}`, wrongOf30AfterRecheck: wrong, pass };
  res.kangxiScan.pass = res.kangxiScan.pass && pass;
  res.passed = res.passed && pass;
  if (!res.passed) res.readyToShip = false;
  w(path.join(WB, "RESULTS.json"), JSON.stringify(res, null, 1) + "\n");
  console.log(JSON.stringify(score, null, 1), "\nreadyToShip", res.readyToShip);
}

const cmd = process.argv[2];
if (cmd === "freeze") freeze();
else if (cmd === "step0") step0();
else if (cmd === "build") build();
else if (cmd === "packets") packets();
else if (cmd === "score") score();
else if (cmd === "score-c") scoreC();
else console.log("usage: run.mts freeze | step0 | build | packets | score");
