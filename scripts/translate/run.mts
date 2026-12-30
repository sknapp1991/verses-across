/**
 * The translation pipeline: one resumable command per text, for making and checking our AI translations to the
 * standard in docs/ai-translation-standard.md (FOBAI-based: brief kept first, full verse check, planted errors,
 * cross-family pass, slant check, frozen pass bar, final fresh sample). First real run: the Dec 29 second pass.
 *
 *   npx tsx scripts/translate/run.mts <version>                 status: which stages are done, what's waiting
 *   npx tsx scripts/translate/run.mts <version> --stage <name>  run (or resume) one stage
 *   npx tsx scripts/translate/run.mts list                      the texts it knows
 *
 * Stages, in order (a rerun skips what is done; state in .cache-translate/<version>/, git-ignored):
 *   brief   records whether a brief was written and kept BEFORE drafting. Never writes one after the fact.
 *   bar     freezes the pass bar into the record (docs/...) BEFORE any check. Never changed once written.
 *           --light --prior "<how much was read before>": cross-family + slant only, for a text read before.
 *   draft   new texts only: refuses unless the brief exists and is committed; writes draft batches + PROMPT.md.
 *   plant   hides ~40 known errors (negation, number, name, omission, person) in the copy the reviewers read; the
 *           answer key goes to ~/.translate-plants/<version>/ (outside the repo).
 *   check   the full verse-by-verse check: writes review batches + PROMPT.md for Claude reviewers (run by the
 *           coordinating session as subagents, one per batch); rerun when every batch's .tsv ends in "#DONE" to
 *           score the plants and list the real findings in candidates.tsv.
 *   xfam    cross-family pass on a LOCAL non-Claude model (Ollama; heavy-jobs row added and removed automatically):
 *           non-English targets are back-translated to English without the source and compared with a reference
 *           English (flags: meaning distance, negation, numbers); English targets are read by the local model as a
 *           second checker (source + English -> mismatches). Then Claude reviewers rule only on the flags.
 *   slant   one reviewer reads only the disputed / doctrine-sensitive verses for theological, political or cultural tilt.
 *   rule    --of check|slant|final: a second Claude reviewer rules yes/no on every proposed change (RULE-PROMPT.md);
 *           rerun to merge the rulings into candidates.tsv.
 *   apply   writes every candidate marked "yes" back to the source-of-truth files and rebuilds (same scripts as before).
 *   pass2/final2  only when the final sample fails the bar: every verse read again (smaller batches), then a new
 *           random sample (another seed) against the same frozen bar.
 *   final   a fresh reviewer reads a random 200 against the source; scored against the frozen bar.
 *   notes   writes the per-verse decision records, data/translation-notes/<version>.json (schema in stageNotes and
 *           the skill): real choices only, from logs that exist (chapter notes, the record's change tables, this pass).
 *   report  writes the numbers into src/lib/ai-translation-checks.json (read by the methods page) and the record.
 *
 * Claude reviewers can't be called from inside this script: review stages write batches and a PROMPT.md, the
 * coordinating Claude session runs one subagent per batch ("Read <PROMPT.md>. Your batch: B03."), then reruns the stage.
 * Decisions: candidates.tsv has a "decision" column (yes / no + note) filled by the coordinating reviewer before apply.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync, appendFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import {
  CACHE, ROOT, SECRET, TEXTS, type Text, type Unit, type Change, key, readJson, writeJson, tsvRows, mulberry, hash, log,
  ollamaGenerate, ollamaEmbed, ollamaUnload, heavyRowAdd, heavyRowRemove, gpuUsedMiB, langName,
} from "./lib.mjs";

const args = process.argv.slice(2);
const version = args[0];
const stageArg = args.includes("--stage") ? args[args.indexOf("--stage") + 1] : undefined;
const STAGES = ["brief", "bar", "draft", "plant", "check", "xfam", "slant", "rule", "apply", "final", "pass2", "final2", "pass3", "final3", "notes", "report"] as const;

type Bar = { plants: number; plantCatchMin: number; finalN: number; finalMaxErrors: number; frozenAt: string; text: string };
type State = { stages: Record<string, { status: "done" | "waiting" | "skipped"; at: string; [k: string]: unknown }>; bar?: Bar };

if (!version || version === "list") {
  for (const t of Object.values(TEXTS)) console.log(`${t.version.padEnd(20)} ${t.title} (${t.srcLang} -> ${langName(t)}), record ${t.record}`);
  process.exit(0);
}
const T: Text = TEXTS[version];
if (!T) throw new Error(`unknown version ${version}; try "list"`);
const DIR = path.join(CACHE, version);
const SDIR = path.join(SECRET, version);
mkdirSync(DIR, { recursive: true });
const statePath = path.join(DIR, "state.json");
const state: State = readJson(statePath, { stages: {} });
const save = () => writeJson(statePath, state);
const mark = (s: string, status: "done" | "waiting" | "skipped", extra: Record<string, unknown> = {}) => {
  // re-read first: another run of this pipeline (e.g. the GPU queue) may have written other stages meanwhile
  const disk: State = readJson(statePath, { stages: {} });
  state.stages = { ...disk.stages, [s]: { ...(disk.stages[s] ?? state.stages[s] ?? {}), status, at: new Date().toISOString(), ...extra } };
  state.bar = state.bar ?? disk.bar;
  save();
};
const units = (): Unit[] => T.load();
const rel = (p: string) => path.relative(ROOT, p).replaceAll("\\", "/");

// ---------- the record (docs/...) ----------
function recordPath() {
  return path.join(ROOT, T.record);
}
function ensureRecord() {
  const p = recordPath();
  if (!existsSync(p)) {
    writeFileSync(p, `# ${T.title}: AI translation (${version}), second pass (Dec 2026)\n\nThe record of the checks run on our AI translation of the ${T.title} from the ${T.srcLang} (scripts/translate/run.mts; standard: docs/ai-translation-standard.md). Brief: ${T.brief.status} (${T.brief.note})\n`, "utf8");
  }
}
function setSection(tag: string, body: string, frozen: boolean) {
  ensureRecord();
  const p = recordPath();
  let txt = readFileSync(p, "utf8");
  const a = `<!-- translate:${tag} ${version} -->`, b = `<!-- /translate:${tag} ${version} -->`;
  if (txt.includes(a)) {
    if (frozen) return false;
    txt = txt.slice(0, txt.indexOf(a)) + a + "\n" + body.trim() + "\n" + txt.slice(txt.indexOf(b));
  } else txt = txt.trimEnd() + `\n\n${a}\n${body.trim()}\n${b}\n`;
  writeFileSync(p, txt, "utf8");
  return true;
}

// ---------- stages ----------
function stageBrief() {
  mark("brief", "done", { brief: T.brief });
  console.log(`brief: ${T.brief.status}. ${T.brief.note} (never written after the fact)`);
}

function stageBar() {
  if (state.bar) return console.log("bar already frozen:", state.bar.text);
  const bar: Bar = {
    plants: 40, plantCatchMin: 0.9, finalN: 200, finalMaxErrors: 2, frozenAt: new Date().toISOString(),
    text: "",
  };
  const full = !args.includes("--light");
  if (!full) {
    // --light must say how much was read before, from the caller, never assume "in full" (hadith, Dec 29: it wasn't)
    const prior = args.includes("--prior") ? args[args.indexOf("--prior") + 1] : "";
    if (!prior) throw new Error('--light needs --prior "<what the record shows was read before, e.g. every verse / about 190 of 413>"');
    bar.plants = 0;
    bar.text =
      `Pass bar, frozen ${bar.frozenAt.slice(0, 16).replace("T", " ")} UTC, before any check of this pass ran ` +
      `(this pass: the cross-family and slant checks only; read against the source before this pass: ${prior}): every flag of the ` +
      `cross-family pass and of the slant check is ruled on by a Claude reviewer, and every confirmed error is fixed and ` +
      `counted; if the confirmed errors exceed 1% of the verses, the text gets another full verse-by-verse pass. ` +
      `The bar is not moved after results are seen.`;
    setSection("bar", `### Second pass (Dec 29): the frozen pass bar\n\n${bar.text}`, true);
    state.bar = bar;
    mark("bar", "done", { light: true });
    return console.log(bar.text);
  }
  bar.text =
    `Pass bar, frozen ${bar.frozenAt.slice(0, 16).replace("T", " ")} UTC, before any check of this pass ran: ` +
    `(1) the full-check reviewers catch at least ${bar.plantCatchMin * 100}% of ~${bar.plants} planted errors ` +
    `(if fewer, the batches with a missed plant are read again by new reviewers); ` +
    `(2) a fresh reviewer's random sample of ${bar.finalN} verses finds at most ${bar.finalMaxErrors} meaning errors (1%) ` +
    `(if more, another full pass); (3) every flag of the cross-family pass and of the slant check is ruled on by a ` +
    `Claude reviewer, and every confirmed error is fixed and counted. The bar is not moved after results are seen.`;
  setSection("bar", `### Second pass (Dec 29): the frozen pass bar\n\n${bar.text}`, true);
  state.bar = bar;
  mark("bar", "done");
  console.log(bar.text);
}

function stageDraft() {
  const t = T as Text & { draft?: unknown };
  if (!t.draft) {
    mark("draft", "skipped", { why: "existing text, drafted before this pipeline" });
    return console.log("draft: skipped (this text was drafted before the pipeline existed)");
  }
  if (T.brief.status !== "kept" || !T.brief.path) throw new Error("draft refused: no kept brief");
  try {
    execSync(`git ls-files --error-unmatch "${T.brief.path}"`, { cwd: ROOT, stdio: "ignore" });
    execSync(`git diff --quiet HEAD -- "${T.brief.path}"`, { cwd: ROOT, stdio: "ignore" });
  } catch {
    throw new Error(`draft refused: the brief ${T.brief.path} must be committed (unchanged since its commit) before any verse is drafted`);
  }
  throw new Error("draft batches: not built yet for this text (add a draft config to its adapter)");
}

// planting: small, known meaning errors a careful reader must catch
const NEG: Record<string, [RegExp, string][]> = {
  es: [[/(^|[\s,;:¿¡])no (?=\p{L})/u, "$1"]],
  it: [[/(^|[\s,;:])non (?=\p{L})/u, "$1"]],
  fr: [[/\bne (\p{L}+) (pas|point|jamais|plus)\b/u, "$1"], [/\bn[’'](\p{L}+) (pas|point|jamais|plus)\b/u, "$1"]],
  de: [[/ nicht\b/u, ""]],
  ru: [[/(^|[\s,;:])не (?=\p{L})/u, "$1"]],
  en: [[/ not\b/u, ""], [/ never\b/u, " always"], [/n't\b/u, ""]],
};
const NUMS: Record<string, string[][]> = {
  es: [["dos", "tres"], ["cinco", "seis"], ["siete", "ocho"], ["diez", "doce"], ["mil", "cien"], ["cuarenta", "cincuenta"], ["veinte", "treinta"]],
  it: [["due", "tre"], ["cinque", "sei"], ["sette", "otto"], ["dieci", "dodici"], ["mila", "cento"], ["quaranta", "cinquanta"], ["venti", "trenta"]],
  fr: [["deux", "trois"], ["cinq", "six"], ["sept", "huit"], ["dix", "douze"], ["mille", "cent"], ["quarante", "cinquante"], ["vingt", "trente"]],
  de: [["zwei", "drei"], ["fünf", "sechs"], ["sieben", "acht"], ["zehn", "zwölf"], ["tausend", "hundert"], ["vierzig", "fünfzig"], ["zwanzig", "dreißig"]],
  ru: [["два", "три"], ["пять", "шесть"], ["семь", "восемь"], ["десять", "двенадцать"], ["тысяч", "сот"], ["сорок", "пятьдесят"], ["двадцать", "тридцать"]],
  en: [["two", "three"], ["five", "six"], ["seven", "eight"], ["ten", "twelve"], ["thousand", "hundred"], ["forty", "fifty"], ["twenty", "thirty"], ["first", "second"], ["one hundred", "one thousand"]],
};
const PERSON: Record<string, string[][]> = {
  es: [["nosotros", "vosotros"], ["nuestro", "vuestro"], ["nuestra", "vuestra"]],
  it: [["noi", "voi"], ["nostro", "vostro"], ["nostra", "vostra"]],
  fr: [["nous", "vous"], ["notre", "votre"], ["nos", "vos"]],
  de: [["uns", "euch"], ["unser", "euer"]],
  ru: [["мы", "вы"], ["нас", "вас"], ["наш", "ваш"]],
  en: [["we", "they"], ["us", "them"], ["our", "their"], ["he", "they"]],
};
const GODWORDS = /^(Señor|Dios|Seigneur|Dieu|HERR|HERRN|Gott|Gottes|Signore|Iddio|Господь|Господа|Господу|Бог|Бога|Богу|Él|Ti|Tu|Te|Toi|Lui|Er|Ihm|Ihn|Du|Dich|Dir|Dein|Он|Его|Ему|Ты|Тебя|Тебе|Твой|Heaven|Way|King|Lord|God|Sage|Master|The|And|But|For|When|Then|This|That|Israel|Jerusalem|Mencius|Confucius|Xibalba|Quiché)$/u;
const wordRe = (w: string) => new RegExp(`(^|[^\\p{L}])(${w})(?=[^\\p{L}]|$)`, "u");

function stagePlant() {
  if (!state.bar) throw new Error("freeze the bar first (--stage bar)");
  if (existsSync(path.join(SDIR, "plants.json"))) return console.log("plants already set; delete", SDIR, "to redo");
  const U = units();
  const pool = U.filter((u) => !(T.priorChecked?.(u)) && u.tr.length > 40);
  const lang = T.target;
  const rnd = mulberry(hash(version + "|plant"));
  const corpus = U.map((u) => u.tr).join("\n");
  // name candidates: capitalised words not at a sentence start, seen at least 3 times, not God-words or pronouns
  const capCount = new Map<string, number>();
  for (const m of corpus.matchAll(/(?<=[\p{Ll},;] )(\p{Lu}[\p{L}’'-]{3,})/gu)) capCount.set(m[1], (capCount.get(m[1]) ?? 0) + 1);
  let names = [...capCount].filter(([w, n]) => n >= 3 && !GODWORDS.test(w)).map(([w]) => w);
  if (lang === "de") {
    // German capitalises every noun: keep only words that are also names in the English reference
    const ref = [...(T.reference?.().values() ?? [])].join(" ");
    names = names.filter((w) => new RegExp(`\\b${w}\\b`).test(ref));
  }
  const kinds = ["negation", "number", "name", "omission", "person"];
  const quota: Record<string, number> = { negation: 12, number: 8, name: 8, omission: 8, person: 4 };
  const plants: { part: string; id: string; kind: string; orig: string; planted: string }[] = [];
  const used = new Set<string>();
  const order = pool.map((u) => [rnd(), u] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  // spread: walk the shuffled pool, try kinds still under quota
  const tryKind = (u: Unit, kind: string): string | null => {
    const t = u.tr;
    if (kind === "negation") {
      for (const [re, rep] of NEG[lang]) if (re.test(t)) return t.replace(re, rep);
    } else if (kind === "number") {
      for (const [a, b] of NUMS[lang].slice().sort(() => rnd() - 0.5)) {
        for (const [x, y] of [[a, b], [b, a]]) if (wordRe(x).test(t)) return t.replace(wordRe(x), `$1${y}`);
      }
    } else if (kind === "name") {
      const here = names.filter((n) => wordRe(n).test(t));
      if (here.length) {
        const n = here[Math.floor(rnd() * here.length)];
        const others = names.filter((m) => m !== n && !t.includes(m) && corpus.split(m).length > 4);
        if (others.length) return t.replace(wordRe(n), `$1${others[Math.floor(rnd() * Math.min(others.length, 40))]}`);
      }
    } else if (kind === "omission") {
      const segs = t.split(/(?<=[,;:])\s/);
      if (segs.length >= 3) {
        const i = 1 + Math.floor(rnd() * (segs.length - 2));
        if (segs[i].split(/\s+/).length >= 3) return segs.filter((_, j) => j !== i).join(" ");
      }
    } else if (kind === "person") {
      for (const [a, b] of PERSON[lang]) {
        for (const [x, y] of [[a, b], [b, a]]) if (wordRe(x).test(t)) return t.replace(wordRe(x), `$1${y}`);
      }
    }
    return null;
  };
  const total = Object.values(quota).reduce((a, b) => a + b, 0);
  for (const u of order) {
    if (plants.length >= total) break;
    const k = key(u);
    if (used.has(k)) continue;
    for (const kind of kinds.slice().sort(() => rnd() - 0.5)) {
      if (quota[kind] <= 0) continue;
      const p = tryKind(u, kind);
      if (p && p !== u.tr) {
        plants.push({ part: u.part, id: u.id, kind, orig: u.tr, planted: p });
        used.add(k);
        quota[kind]--;
        break;
      }
    }
    // keep plants spread over the whole text: skip ahead a little
    if (plants.length && rnd() < 0.5) continue;
  }
  mkdirSync(SDIR, { recursive: true });
  writeJson(path.join(SDIR, "plants.json"), plants);
  mark("plant", "done", { plants: plants.length, byKind: Object.fromEntries(kinds.map((k) => [k, plants.filter((p) => p.kind === k).length])) });
  console.log(`planted ${plants.length} errors (answer key in ${SDIR}, outside the repo)`, state.stages.plant.byKind);
}

function plantsMap() {
  const p = path.join(SDIR, "plants.json");
  const arr: { part: string; id: string; kind: string; orig: string; planted: string }[] = readJson(p, []);
  return new Map(arr.map((x) => [key(x), x]));
}

/** Packets of ~maxV verses / ~maxC characters, breaking at part boundaries where it can. */
function batches(list: Unit[], maxV: number, maxC: number) {
  const out: Unit[][] = [];
  let cur: Unit[] = [], c = 0;
  for (const u of list) {
    const n = u.src.length + u.tr.length;
    if (cur.length && (cur.length >= maxV || c + n > maxC)) {
      out.push(cur);
      cur = [];
      c = 0;
    }
    cur.push(u);
    c += n;
  }
  if (cur.length) {
    // a small tail joins the batch before it
    if (out.length && cur.length < maxV / 5) out[out.length - 1].push(...cur);
    else out.push(cur);
  }
  return out;
}
const SRC_TAG = () => T.srcCode.toUpperCase();
function packetText(b: Unit[], extra?: (u: Unit) => string) {
  const out: string[] = [];
  let part = "";
  for (const u of b) {
    if (u.part !== part) out.push(`===== ${(part = u.part)} =====`);
    out.push(`[${u.part} ${u.id}]\n${SRC_TAG()}: ${u.src}\nTR: ${u.tr}${extra ? "\n" + extra(u) : ""}\n`);
  }
  return out.join("\n");
}

const ROWFORMAT = (file: string) =>
  `Output: ${file}, UTF-8, one line per change, TAB-separated, no header:\n` +
  `  <part>\t<verse id>\t<kind>\t<exact old text: a substring that occurs ONCE in that verse's TR>\t<new text>\t<reason, citing the source>\n` +
  `Kinds: meaning (says something the source does not: wrong sense, subject/object, tense that changes the sense, a negation lost or added), ` +
  `person (wrong person or number), omission (a word or phrase of the source left out), addition (something the source doesn't have, ` +
  `including an added "because/therefore" for a plain "and"), grammar (ungrammatical or garbled), number (any number wrong), ` +
  `name (a wrong person or place, or a form inconsistent with the rest), style (a clear break of the stated register only; do not rewrite for taste). ` +
  `In the verse-id column write only the id (e.g. 2:4), not the part name. Keep old/new short but unique within the verse, and make the new text fit the sentence. No tabs inside fields. ` +
  `Append as you go (a chapter or two at a time) so a stop loses nothing; if the file already exists, continue after its last verse. ` +
  `When you have read every verse of your packet, add a last line: #DONE <number of verses you read>.`;

function reviewPrompt(stage: string, file: string, scope: string) {
  return `# ${stage} review: ${T.title} (${version}), our AI translation from the ${T.srcLang} into ${langName(T)}
Repo: ${ROOT} (public: no personal info). Do NOT edit any translation or data file; do NOT commit; do not open
~/.translate-plants or anything under .cache-translate except your own packet and output, and judge only from your
packet and the conventions: do not open the translation's own files (data/ai-translations, data/texts). You are a fresh reviewer:
you did not make this translation.

Read first: ${T.conventions}. Choices recorded there are decisions, not errors.

Your packet: ${path.dirname(file)}/<BATCH>-packet.txt. ${scope}

Checklist for every verse (the commonest slips in our earlier passes; look for each one):
1. A "because / therefore / so" where the source has a plain "and"/"but" (or nothing): an addition that changes the logic.
2. Mood: command vs future (and wish/subjunctive) swapped.
3. Person or number of verbs and pronouns (he/they, thou/you, I/we, singular/plural).
4. Participles and absolute constructions given the wrong subject; who does what to whom.
5. Lost or added negations ("not all" is not "none").
6. Words added (all, God, adjectives) or left out; a wrong sense of a word; a whole clause missing.
7. Every number, and every name (a different person or place named?).

${ROWFORMAT(path.dirname(file) + "/<BATCH>.tsv")}

Then report back in a few lines: verses read, changes by kind, and your overall judgement of the translation.
`;
}

function stageCheck() {
  if (!state.bar) throw new Error("freeze the bar first (--stage bar)");
  const cdir = path.join(DIR, "check");
  mkdirSync(cdir, { recursive: true });
  const st = state.stages.check;
  if (!st || st.status !== "waiting" && st.status !== "done") {
    const plants = plantsMap();
    const U = units().filter((u) => !(T.priorChecked?.(u)));
    const shown = U.map((u) => ({ ...u, tr: plants.get(key(u))?.planted ?? u.tr }));
    const maxC = T.target === "en" ? 90_000 : 100_000;
    const bs = batches(shown, 340, maxC);
    const names: string[] = [];
    bs.forEach((b, i) => {
      const n = `B${String(i + 1).padStart(2, "0")}`;
      names.push(n);
      writeFileSync(path.join(cdir, `${n}-packet.txt`), packetText(b), "utf8");
    });
    writeFileSync(path.join(cdir, "PROMPT.md"), reviewPrompt("Full verse-by-verse", path.join(cdir, "B.tsv"),
      `Each entry shows the source (${SRC_TAG()}) and our translation (TR). Check EVERY verse against the source, clause by clause.`), "utf8");
    mark("check", "waiting", { batches: names, verses: U.length, sizes: bs.map((b) => b.length), prior: units().length - U.length });
    console.log(`check: ${U.length} verses in ${bs.length} batches (${bs.map((b) => b.length).join(", ")}); prompt ${rel(path.join(cdir, "PROMPT.md"))}`);
    console.log(`Run one reviewer per batch: "Read ${rel(path.join(cdir, "PROMPT.md"))} and follow it. Your batch: B01." Then rerun this stage.`);
    return;
  }
  ingestReview("check", cdir, st.batches as string[], true);
}

/** Score plants (check only) and turn reviewers' rows into candidates.tsv (decision column left for the coordinator). */
function ingestReview(stage: string, dir: string, names: string[], scorePlants: boolean) {
  const missing = names.filter((n) => !existsSync(path.join(dir, n + ".tsv")) || !/#DONE/.test(readFileSync(path.join(dir, n + ".tsv"), "utf8")));
  if (missing.length) return console.log(`${stage}: waiting for ${missing.join(", ")} (each .tsv must end with "#DONE <n>")`);
  const cur = new Map(units().map((u) => [key(u), u]));
  const plants: ReturnType<typeof plantsMap> = scorePlants ? plantsMap() : new Map();
  const caught = new Set<string>();
  const cands: string[][] = [];
  const done: Record<string, number> = {};
  for (const n of names) {
    const txt = readFileSync(path.join(dir, n + ".tsv"), "utf8");
    done[n] = +(txt.match(/#DONE\s+(\d+)/)?.[1] ?? 0);
    for (const r of tsvRows(path.join(dir, n + ".tsv"))) {
      if (r.length < 5) continue;
      const [rawPart, rawId, kind, old, nw, reason = ""] = r;
      let part = rawPart;
      let id = rawId.startsWith(part + " ") ? rawId.slice(part.length + 1).trim() : rawId.trim(); // some write "tob 2:4"
      // some write the book as the part and "13:2" as the id, where the text's parts are "book/chapter"
      const m = !part.includes("/") && /^(\d+)[:.](\w+)$/.exec(id);
      if (m && cur.has(`${part}/${m[1]}|${m[2]}`)) [part, id] = [`${part}/${m[1]}`, m[2]];
      const chp = part.includes("/") ? part.split("/")[1] : "";
      if (chp && new RegExp(`^${chp}[:.]\\w+$`).test(id)) id = id.slice(chp.length + 1); // some write "15:22" for verse 22
      const k = `${part}|${id}`;
      const p = plants.get(k);
      const orig = cur.get(k)?.tr ?? "";
      if (p) {
        // does the row touch the planted region? (common prefix/suffix of original vs planted)
        let a = 0;
        while (a < p.orig.length && p.orig[a] === p.planted[a]) a++;
        let b = 0;
        while (b < p.planted.length - a && p.orig[p.orig.length - 1 - b] === p.planted[p.planted.length - 1 - b]) b++;
        const lo = a - 4, hi = p.planted.length - b + 4;
        const at = p.planted.indexOf(old);
        if (at >= 0 && at <= hi && at + old.length >= lo) {
          caught.add(k);
          const fixed = p.planted.replace(old, () => nw);
          if (fixed === p.orig || orig.split(old).length !== 2) continue; // a fix of the plant only
          cands.push([stage, n, part, id, kind, old, nw, reason, "?", "touches a planted error: check it is a real change before applying"]);
          continue;
        }
      }
      if (orig.split(old).length !== 2) {
        cands.push([stage, n, part, id, kind, old, nw, reason, "?", "old text not found once in the current verse"]);
        continue;
      }
      cands.push([stage, n, part, id, kind, old, nw, reason, "", ""]);
    }
  }
  const head = ["stage", "reviewer", "part", "id", "kind", "old", "new", "reason", "decision", "note"];
  const cpath = path.join(dir, "candidates.tsv");
  // keep decisions already made
  const prev = new Map(tsvRows(cpath).slice(1).map((r) => [r.slice(0, 6).join("\t"), r]));
  const rows = cands.map((c) => {
    const p = prev.get(c.slice(0, 6).join("\t"));
    return p ? p : c;
  });
  // rows the coordinator added by hand (reviewer "coord") are kept
  rows.push(...tsvRows(cpath).slice(1).filter((r) => r[1] === "coord"));
  writeFileSync(cpath, [head, ...rows].map((r) => r.join("\t")).join("\n") + "\n", "utf8");
  const extra: Record<string, unknown> = { candidates: rows.length, read: done };
  if (scorePlants) {
    const missed = [...plants.values()].filter((p) => !caught.has(key(p)));
    extra.plants = plants.size;
    extra.caught = caught.size;
    extra.missed = missed.map((p) => `${p.part} ${p.id} ${p.kind}`);
    const byKind: Record<string, string> = {};
    for (const k of new Set([...plants.values()].map((p) => p.kind))) {
      const all = [...plants.values()].filter((p) => p.kind === k);
      byKind[k] = `${all.filter((p) => caught.has(key(p))).length}/${all.length}`;
    }
    extra.caughtByKind = byKind;
    console.log(`plants caught ${caught.size}/${plants.size}`, byKind, missed.length ? `missed: ${extra.missed}` : "");
  }
  mark(stage, "done", extra);
  console.log(`${stage}: ${rows.length} candidate changes in ${rel(cpath)}; fill the decision column (yes/no), then --stage apply`);
}

// ---------- cross-family pass (local model) ----------
const NEGW = /\b(not|no|never|nor|neither|none|nothing|nobody|cannot|without)\b|n't\b/gi;
const NUMW = /\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|myriads?|\d[\d,]*)\b/gi;
const cos = (a: number[], b: number[]) => {
  let d = 0, x = 0, y = 0;
  for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; }
  return d / Math.sqrt(x * y);
};

async function waitGpu() {
  for (let i = 0; i < 120; i++) {
    const used = gpuUsedMiB();
    if (used < 0 || used < 4000) return;
    console.log(`GPU busy (${used} MiB used): waiting (one GPU job at a time)`);
    await new Promise((r) => setTimeout(r, 60_000));
  }
  throw new Error("GPU stayed busy for 2 hours");
}

async function stageXfam() {
  const xdir = path.join(DIR, "xfam");
  mkdirSync(xdir, { recursive: true });
  const st = state.stages.xfam;
  if (st?.status === "waiting") return ingestXfam(xdir, st.batches as string[]);
  if (st?.status === "done") return console.log("xfam done", st);
  if (T.xfam.mode === "none") {
    mark("xfam", "skipped", { why: T.xfam.reason });
    return console.log("xfam: no local model can read the source:", T.xfam.reason);
  }
  // --sample N (or the adapter's xfamSample): a fixed random sample instead of every verse, for texts already read in full
  const sampleN = args.includes("--sample") ? +args[args.indexOf("--sample") + 1] : (T as Text & { xfamSample?: number }).xfamSample;
  let U = units();
  if (sampleN && sampleN < U.length) {
    const rnd = mulberry(hash(version + "|xfam-sample"));
    const keep = new Set(U.map((_, i) => [rnd(), i] as const).sort((a, b) => a[0] - b[0]).slice(0, sampleN).map((x) => x[1]));
    U = U.filter((_, i) => keep.has(i));
  }
  const model = T.xfam.model;
  const tag = `${version} xfam`;
  const out = path.join(xdir, T.xfam.mode === "bt" ? "bt.tsv" : "check.jsonl");
  const have = new Set<string>();
  if (existsSync(out)) for (const l of readFileSync(out, "utf8").split("\n")) {
    if (!l.trim()) continue;
    if (T.xfam.mode === "bt") have.add(l.split("\t").slice(0, 2).join("|"));
    else have.add(JSON.parse(l).k);
  }
  const todo = U.filter((u) => !have.has(key(u)));
  if (todo.length) {
    await waitGpu();
    heavyRowAdd(tag, `Ollama ${model}: cross-family pass over ${todo.length} verses of ${version} (keep_alive 0 after)`, "GPU ~8-14 GB VRAM, RAM ~2 GB", Math.max(1, todo.length / 2000));
    try {
      let n = 0;
      const t0 = Date.now();
      for (const u of todo) {
        if (T.xfam.mode === "bt") {
          const L = langName(T);
          const code = T.target;
          const prompt = `You are a professional ${L} (${code}) to English (en) translator. Your goal is to accurately convey the meaning and nuances of the original ${L} text while adhering to English grammar, vocabulary, and cultural sensitivities.\nProduce only the English translation, without any additional explanations or commentary. Please translate the following ${L} text into English:\n\n\n${u.tr}`;
          const en = (await ollamaGenerate(model, prompt, { num_predict: Math.min(2000, 60 + u.tr.length) })).split(/\s+/).join(" ");
          appendFileSync(out, `${u.part}\t${u.id}\t${en}\n`, "utf8");
        } else {
          const prompt = `You are checking a translation from ${T.srcLang} into English for real errors. Compare them clause by clause.\nReport a problem ONLY if you are sure the English contradicts or misstates the source: a negation lost or added, a wrong number, a wrong person or place named, subject and object swapped, or a whole clause missing or invented. Do NOT report word choices, synonyms, older vs modern names for animals or things, smoothing, explanations in brackets, or anything you are unsure about. Most good translations have no problems: then answer {"ok": true}.\n\nSOURCE:\n${u.src}\n\nENGLISH:\n${u.tr}\n\nAnswer with JSON only: {"ok": true} or {"ok": false, "problems": [{"quote": "<the English words>", "issue": "<what the source says instead>"}]}`;
          const raw = await ollamaGenerate(model, prompt, { num_predict: 700, num_ctx: 16384 }, false);
          let j: { ok?: boolean; problems?: unknown[] } = {};
          try { j = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)); } catch { j = { ok: false, problems: [{ quote: "", issue: "unparsed: " + raw.slice(0, 300) }] }; }
          appendFileSync(out, JSON.stringify({ k: key(u), ok: j.ok !== false, problems: j.problems ?? [] }) + "\n", "utf8");
        }
        if (++n % 100 === 0) log(xdir, `${version} xfam ${n}/${todo.length} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
      }
    } finally {
      await ollamaUnload(model);
      heavyRowRemove(tag);
    }
  }
  // flags
  const cur = new Map(U.map((u) => [key(u), u]));
  const flags: { k: string; why: string; extra: string }[] = [];
  if (T.xfam.mode === "bt") {
    const bt = new Map(readFileSync(out, "utf8").split("\n").filter(Boolean).map((l) => { const [p, i, e] = l.split("\t"); return [`${p}|${i}`, e]; }));
    const ref: Map<string, string> = T.reference?.() ?? new Map();
    const keys = U.map(key).filter((k) => bt.has(k) && ref.has(k));
    const embPath = path.join(xdir, "sim.json");
    let sims: Record<string, number> = readJson(embPath, {});
    const need = keys.filter((k) => sims[k] === undefined);
    if (need.length) {
      await waitGpu();
      heavyRowAdd(tag, `Ollama bge-m3: similarity of ${need.length} back-translations (${version})`, "GPU ~2 GB", 1);
      try {
        for (let i = 0; i < need.length; i += 32) {
          const ks = need.slice(i, i + 32);
          const e = await ollamaEmbed("bge-m3:567m", [...ks.map((k) => bt.get(k)!), ...ks.map((k) => ref.get(k)!)]);
          ks.forEach((k, j) => (sims[k] = cos(e[j], e[j + ks.length])));
        }
      } finally {
        await ollamaUnload("bge-m3:567m");
        heavyRowRemove(tag);
      }
      writeJson(embPath, sims);
    }
    const vals = keys.map((k) => sims[k]).sort((a, b) => a - b);
    const med = vals[Math.floor(vals.length / 2)];
    const mad = vals.map((v) => Math.abs(v - med)).sort((a, b) => a - b)[Math.floor(vals.length / 2)];
    const low = med - 4 * mad;
    for (const k of keys) {
      const b = bt.get(k)!, r = ref.get(k)!;
      const why: string[] = [];
      if (sims[k] < low) why.push(`low similarity to the reference (${sims[k].toFixed(3)}; median ${med.toFixed(3)})`);
      const nb = (b.match(NEGW) ?? []).length, nr = (r.match(NEGW) ?? []).length;
      if ((nb === 0) !== (nr === 0) || Math.abs(nb - nr) >= 2) why.push(`negations: back-translation ${nb}, reference ${nr}`);
      const numb = new Set((b.match(NUMW) ?? []).map((x) => x.toLowerCase().replace(/s$/, "")));
      const numr = new Set((r.match(NUMW) ?? []).map((x) => x.toLowerCase().replace(/s$/, "")));
      const diff = [...numb].filter((x) => !numr.has(x)).concat([...numr].filter((x) => !numb.has(x))).filter((x) => x !== "one");
      if (diff.length) why.push(`numbers differ: ${diff.join(", ")}`);
      if (why.length) flags.push({ k, why: why.join("; "), extra: `BT (${model}, made without the source): ${b}\nREF (${T.referenceName}): ${r}` });
    }
    mark("xfam", "waiting", { model, mode: "bt", verses: U.length, backTranslated: bt.size, compared: keys.length, flags: flags.length, simMedian: med, simCut: low });
  } else {
    for (const l of readFileSync(out, "utf8").split("\n").filter(Boolean)) {
      const j = JSON.parse(l) as { k: string; ok: boolean; problems: { quote?: string; issue?: string }[] };
      if (!j.ok && cur.has(j.k)) flags.push({ k: j.k, why: "local checker", extra: `CHECKER (${model}): ${j.problems.map((p) => `"${p.quote ?? ""}": ${p.issue ?? ""}`).join(" | ")}` });
    }
    mark("xfam", "waiting", { model, mode: "check", verses: U.length, flags: flags.length });
  }
  writeFileSync(path.join(xdir, "flags.tsv"), flags.map((f) => `${f.k.replace("|", "\t")}\t${f.why}`).join("\n") + "\n", "utf8");
  // packets for Claude rulers
  const fu = flags.map((f) => ({ ...cur.get(f.k)!, note: `FLAG: ${f.why}\n${f.extra}` }));
  const bs = batches(fu, 150, 90_000);
  const names = bs.map((_, i) => `X${String(i + 1).padStart(2, "0")}`);
  bs.forEach((b, i) => writeFileSync(path.join(xdir, `${names[i]}-packet.txt`), packetText(b, (u) => (u as Unit & { note: string }).note), "utf8"));
  writeFileSync(path.join(xdir, "PROMPT.md"), `# Cross-family flags: rule on each one. ${T.title} (${version}), ${T.srcLang} -> ${langName(T)}
Repo: ${ROOT} (public). Do NOT edit any translation or data file; do NOT commit. You are a fresh Claude reviewer.
Read first: ${T.conventions}.

A local model from a different family (${model}, not Claude) flagged these verses. ${T.xfam.mode === "bt" ? `It translated our ${langName(T)} back into English WITHOUT seeing the source (BT); a script compared that with a reference English made from the same source (REF) and flagged meaning distance, negations and numbers. Most flags will be harmless (the reference is older, freer, or the back-translation slipped).` : `It read the source and our English and listed mismatches. Small local models over-flag and misread classical texts: most flags will be wrong.`}
These are LEADS ONLY. For each flagged verse, read the SOURCE (${SRC_TAG()}) and our translation (TR) yourself and decide: is TR wrong?

Your packet: ${rel(xdir)}/<BATCH>-packet.txt. Write ${rel(xdir)}/<BATCH>.tsv, one line PER FLAGGED VERSE, TAB-separated:
  <part>\t<verse id>\tok\t\t\t\t<one-line reason>                     (TR is faithful; the flag was a false alarm)
  <part>\t<verse id>\terror\t<kind>\t<exact old text, once in TR>\t<new text>\t<reason citing the source>
Kinds: meaning, person, omission, addition, grammar, number, name. Only real errors against the SOURCE; not taste.
Append as you go; end with a line #DONE <verses ruled>. Then report: verses ruled, errors by kind, false alarms.
`, "utf8");
  mark("xfam", "waiting", { batches: names });
  console.log(`xfam: ${flags.length} flags in ${names.length} packets; run one Claude ruler per packet ("Read ${rel(path.join(xdir, "PROMPT.md"))}. Your batch: X01."), then rerun --stage xfam`);
}

function ingestXfam(xdir: string, names: string[]) {
  const missing = names.filter((n) => !existsSync(path.join(xdir, n + ".tsv")) || !/#DONE/.test(readFileSync(path.join(xdir, n + ".tsv"), "utf8")));
  if (missing.length) return console.log(`xfam: waiting for ${missing.join(", ")}`);
  const cur = new Map(units().map((u) => [key(u), u]));
  let ok = 0, err = 0;
  const cands: string[][] = [];
  for (const n of names) for (const r of tsvRows(path.join(xdir, n + ".tsv"))) {
    if (r[2] === "ok") { ok++; continue; }
    if (r[2] !== "error") continue;
    err++;
    const [part, rawId, , kind, old, nw, reason = ""] = r;
    const id = rawId.startsWith(part + " ") ? rawId.slice(part.length + 1).trim() : rawId.trim();
    const t = cur.get(`${part}|${id}`)?.tr ?? "";
    cands.push(["xfam", n, part, id, kind, old, nw, reason, t.split(old).length === 2 ? "" : "?", t.split(old).length === 2 ? "" : "old text not found once"]);
  }
  const cpath = path.join(xdir, "candidates.tsv");
  const prev = new Map(tsvRows(cpath).slice(1).map((r) => [r.slice(0, 6).join("\t"), r]));
  const rows = cands.map((c) => prev.get(c.slice(0, 6).join("\t")) ?? c);
  writeFileSync(cpath, [["stage", "reviewer", "part", "id", "kind", "old", "new", "reason", "decision", "note"], ...rows].map((r) => r.join("\t")).join("\n") + "\n", "utf8");
  mark("xfam", "done", { ruledOk: ok, ruledError: err });
  console.log(`xfam: ${ok} false alarms, ${err} errors proposed -> ${rel(cpath)}`);
}

// ---------- slant ----------
function stageSlant() {
  const sdir = path.join(DIR, "slant");
  mkdirSync(sdir, { recursive: true });
  const st = state.stages.slant;
  if (st?.status === "waiting" || st?.status === "done") return ingestReview("slant", sdir, st.batches as string[], false);
  const U = units();
  const named = new Set(T.slantVerses ?? []);
  const scored = U.map((u) => {
    const hits = T.slantTerms ? new Set((u.src.match(new RegExp(T.slantTerms.source, "gu")) ?? [])).size : 0;
    return { u, s: named.has(key(u)) ? 1000 : hits };
  }).filter((x) => x.s > 0);
  const rnd = mulberry(hash(version + "|slant"));
  scored.sort((a, b) => b.s - a.s || rnd() - 0.5);
  const pick: Unit[] = [];
  let c = 0;
  for (const { u } of scored) {
    if (pick.length >= 260 || c + u.src.length + u.tr.length > 110_000) continue;
    pick.push(u);
    c += u.src.length + u.tr.length;
  }
  const order = new Map(U.map((u, i) => [key(u), i]));
  pick.sort((a, b) => order.get(key(a))! - order.get(key(b))!);
  writeFileSync(path.join(sdir, "S01-packet.txt"), packetText(pick), "utf8");
  writeFileSync(path.join(sdir, "PROMPT.md"), `# Slant check: ${T.title} (${version}), ${T.srcLang} -> ${langName(T)}
Repo: ${ROOT} (public). Do NOT edit any translation or data file; do NOT commit. You are a fresh reviewer.
Read first: ${T.conventions}.

Your packet ${rel(sdir)}/S01-packet.txt holds only the disputed and doctrine-sensitive verses (divine names and titles,
key theological, political or cultural terms${named.size ? "; verses that readers' traditions dispute" : ""}). Look ONLY for slant: a rendering that
tilts the source toward a theology, politics or culture it doesn't state (e.g. a Christian, Catholic, Protestant,
Confucian, Daoist or modern reading read into the words; a divine title made stronger or weaker; a term rendered
differently from its other occurrences to favour a doctrine; a political judgement softened or sharpened; a culture's
practice made to look better or worse). A faithful rendering of a source that itself states a doctrine is NOT slant.

${ROWFORMAT(rel(sdir) + "/S01.tsv").replace("Kinds: ", "Use kind \"slant\" (or the usual kinds if you see a plain error). Kinds: ")}

Then report: verses read, slant findings, and whether the divine names and key terms are rendered consistently.
`, "utf8");
  mark("slant", "waiting", { batches: ["S01"], verses: pick.length, of: scored.length });
  console.log(`slant: ${pick.length} verses (of ${scored.length} with key terms) in S01; "Read ${rel(path.join(sdir, "PROMPT.md"))}. Your batch: S01."`);
}

// ---------- rulings on candidates (a second Claude reviewer decides each proposed change) ----------
function stageRule() {
  const of = args.includes("--of") ? args[args.indexOf("--of") + 1] : "check";
  const dir = path.join(DIR, of);
  const cpath = path.join(dir, "candidates.tsv");
  const rows = tsvRows(cpath);
  if (!rows.length) throw new Error(`no ${of}/candidates.tsv yet`);
  const head = rows[0], body = rows.slice(1);
  const rp = path.join(dir, "RULINGS.tsv");
  if (existsSync(rp) && /#DONE/.test(readFileSync(rp, "utf8"))) {
    const dec = new Map(tsvRows(rp).map((r) => [+r[0], r]));
    let yes = 0, no = 0;
    body.forEach((r, i) => {
      const d = dec.get(i + 1);
      if (!d) return;
      r[8] = d[1].trim().toLowerCase().startsWith("yes") ? "yes" : "no";
      if (d[1].includes("|")) { const [, nw] = d[1].split("|"); if (nw?.trim()) r[6] = nw.trim(); }
      r[9] = (d[2] ?? "").trim();
      if (r[8] === "yes") yes++; else no++;
    });
    writeFileSync(cpath, [head, ...body].map((r) => r.join("\t")).join("\n") + "\n", "utf8");
    mark(`rule-${of}`, "done", { yes, no, undecided: body.length - yes - no });
    return console.log(`rule ${of}: ${yes} yes, ${no} no, ${body.length - yes - no} undecided -> ${rel(cpath)}; next --stage apply`);
  }
  const cur = new Map(units().map((u) => [key(u), u]));
  const sib = (T as Text & { siblings?: () => Map<string, string>[] }).siblings?.() ?? [];
  const out = body.map((r, i) => {
    const u = cur.get(`${r[2]}|${r[3]}`);
    const others = sib.map((m, j) => `  OTHER${j + 1}: ${m.get(`${r[2]}|${r[3]}`) ?? ""}`).join("\n");
    return `#${i + 1} [${r[2]} ${r[3]}] proposed by ${r[1]} (${r[4]}): "${r[5]}" -> "${r[6]}"\n  reason: ${r[7]}${r[9] ? `\n  pipeline note: ${r[9]}` : ""}\n  ${SRC_TAG()}: ${u?.src ?? ""}\n  TR: ${u?.tr ?? ""}${others ? "\n" + others : ""}\n`;
  });
  writeFileSync(path.join(dir, "RULE-packet.txt"), out.join("\n"), "utf8");
  writeFileSync(path.join(dir, "RULE-PROMPT.md"), `# Rule on proposed changes: ${T.title} (${version}), ${T.srcLang} -> ${langName(T)}
Repo: ${ROOT} (public). Do NOT edit any translation or data file; do NOT commit. You did not translate this text and
did not propose these changes: you decide each one.
Read first: ${T.conventions}. Policy: translate what the source on disk says; where the source has an evident slip, the
translation keeps the sense and a chapter note (already listed in the record) says what the source has: such verses
are decisions, not errors. Don't rule for taste: "yes" only if the current TR misstates the source (or breaks the
stated register clearly) and the new text is right and fits the sentence.
MINOR (the frozen bar's words): a ruler may mark a confirmed fix "MINOR" (a particle or nuance that does not change
what is said). Only such a fix may be marked: begin its why with "MINOR:". A left-out word that carries content
(a noun, verb, adjective; not a particle such as "for", "then", "so", "indeed"), a left-out clause, words added
without brackets, or anything that changes what is said is not MINOR. MINOR fixes are still applied; they are
counted apart from meaning errors.${T.bracketRule ? `\nThe bracket rule (house rule): ${T.bracketRule}` : ""}${sib.length ? "\nOTHER lines are the same verse in our other languages' versions (already fully checked), for comparison only." : ""}

Packet: ${rel(path.join(dir, "RULE-packet.txt"))} (${body.length} proposals, numbered).
Write ${rel(rp)}, one line per proposal, TAB-separated:  <number>\\t<yes|no>\\t<one line why>
To accept with a corrected new text write "yes|<corrected new text>" in the second column (the old text stays as proposed).
End with a line #DONE <count>. Then report: yes / no counts and any proposal you were unsure about.
`, "utf8");
  mark(`rule-${of}`, "waiting", { proposals: body.length });
  console.log(`rule ${of}: ${body.length} proposals; "Read ${rel(path.join(dir, "RULE-PROMPT.md"))} and follow it."`);
}

// ---------- apply ----------
function stageApply() {
  const ap = path.join(DIR, "applied.tsv");
  const applied = new Set(tsvRows(ap).map((r) => r.slice(0, 7).join("\t")));
  const todo: string[][] = [];
  for (const s of ["check", "xfam", "slant", "final", "pass2", "final2", "pass3", "final3"]) {
    for (const r of tsvRows(path.join(DIR, s, "candidates.tsv")).slice(1)) {
      if ((r[8] ?? "").trim().toLowerCase() === "yes" && !applied.has(r.slice(0, 7).join("\t"))) todo.push(r);
    }
  }
  if (!todo.length) return console.log("apply: nothing new marked yes");
  if (!T.apply) throw new Error(`${version}: no apply path for this text; fix by hand and record it`);
  const changes: Change[] = todo.map((r) => ({ part: r[2], id: r[3], old: r[5], new: r[6] }));
  T.apply(changes);
  for (const r of todo) appendFileSync(ap, r.join("\t") + "\n", "utf8");
  mark("apply", "done", { applied: tsvRows(ap).length });
  console.log(`apply: ${todo.length} changes written and rebuilt (${tsvRows(ap).length} in all)`);
}

// ---------- final sample ----------
function stageFinal() {
  if (!state.bar) throw new Error("no frozen bar");
  const fdir = path.join(DIR, "final");
  mkdirSync(fdir, { recursive: true });
  const st = state.stages.final;
  if (st?.status === "waiting" || st?.status === "done") {
    ingestReview("final", fdir, (st.batches as string[] | undefined) ?? ["F01"], false);
    const rows = tsvRows(path.join(fdir, "candidates.tsv")).slice(1);
    const decided = rows.filter((r) => r[8]);
    // meaning errors (the bar's unit): wrong sense, person, number, name, omission, addition; not grammar or style slips
    // (a ruler may mark a fix "MINOR:" in its note: a particle or nuance that does not change what is said)
    const errors = rows.filter((r) => !/^(style|grammar)/.test(r[4]) && (r[8] ?? "").toLowerCase().startsWith("yes") && !/^minor\b/i.test((r[9] ?? "").trim())).length;
    const pass = decided.length === rows.length ? errors <= state.bar.finalMaxErrors : undefined;
    mark("final", "done", { errors, decided: decided.length, findings: rows.length, pass });
    return console.log(`final: ${rows.length} findings, ${errors} confirmed errors (bar ≤ ${state.bar.finalMaxErrors})`, pass === undefined ? "(decide every row first)" : pass ? "PASS" : "FAIL");
  }
  const U = units();
  const rnd = mulberry(hash(version + "|final200"));
  const idx = U.map((_, i) => i).sort(() => 0).map((i) => [rnd(), i] as const).sort((a, b) => a[0] - b[0]).slice(0, state.bar.finalN).map((x) => x[1]).sort((a, b) => a - b);
  const pick = idx.map((i) => U[i]);
  writeJson(path.join(fdir, "sample.json"), pick.map(key));
  // one fresh reviewer per ~150k characters (long prose passages): F01, F02...
  const fb = batches(pick, 200, 150_000);
  const fnames = fb.map((_, i) => `F${String(i + 1).padStart(2, "0")}`);
  fb.forEach((b, i) => writeFileSync(path.join(fdir, `${fnames[i]}-packet.txt`), packetText(b), "utf8"));
  writeFileSync(path.join(fdir, "PROMPT.md"), reviewPrompt("Final random-sample", path.join(fdir, "F.tsv"),
    `It holds a random sample of ${pick.length} verses from the whole text (after this pass's fixes). Read every verse against the source, clause by clause, as if nothing had been checked before.`), "utf8");
  mark("final", "waiting", { n: pick.length, batches: fnames });
  console.log(`final: ${pick.length} verses in ${fnames.join(", ")}; "Read ${rel(path.join(fdir, "PROMPT.md"))}. Your batch: F01."`);
}

// ---------- second full pass, when the final sample fails the frozen bar ----------
/** pass2: every verse read again by new reviewers, in smaller batches (no plants: the first pass already tested the
 *  reviewers); then final2: a new random sample (different seed) scored against the same frozen bar. */
function stagePassN(n: number) {
  const name = `pass${n}`, prevFinal = n === 2 ? "final" : `final${n - 1}`;
  const dir = path.join(DIR, name);
  mkdirSync(dir, { recursive: true });
  const st = state.stages[name];
  if (st?.status === "waiting" || st?.status === "done") return ingestReview(name, dir, st.batches as string[], false);
  if (state.stages[prevFinal]?.pass !== false) throw new Error(`${name} runs only when the ${prevFinal} sample failed the bar`);
  const U = units();
  const bs = batches(U, 200, 45_000);
  const letter = n === 2 ? "P" : "Q";
  const names = bs.map((_, i) => `${letter}${String(i + 1).padStart(2, "0")}`);
  bs.forEach((b, i) => writeFileSync(path.join(dir, `${names[i]}-packet.txt`), packetText(b), "utf8"));
  writeFileSync(path.join(dir, "PROMPT.md"), reviewPrompt(`Full pass ${n} (after a failed final sample)`, path.join(dir, `${letter}.tsv`),
    `The last final sample found more errors than the frozen bar allows, so every verse is read again, in smaller batches. Each entry shows the source (${SRC_TAG()}) and our translation (TR). Check EVERY verse against the source, clause by clause, including small things (who speaks, singular/plural, a question made a statement, added small words, a word rendered differently from the source's plain sense).`), "utf8");
  mark(name, "waiting", { batches: names, verses: U.length });
  console.log(`${name}: ${U.length} verses in ${names.length} batches; "Read ${rel(path.join(dir, "PROMPT.md"))}. Your batch: ${names[0]}."`);
}
function stageFinalN(n: number) {
  if (!state.bar) throw new Error("no frozen bar");
  const name = `final${n}`;
  const fdir = path.join(DIR, name);
  mkdirSync(fdir, { recursive: true });
  const st = state.stages[name];
  if (st?.status === "waiting" || st?.status === "done") {
    ingestReview(name, fdir, st.batches as string[], false);
    const rows = tsvRows(path.join(fdir, "candidates.tsv")).slice(1);
    const decided = rows.filter((r) => r[8]);
    const errors = rows.filter((r) => !/^(style|grammar)/.test(r[4]) && (r[8] ?? "").toLowerCase().startsWith("yes") && !/^minor\b/i.test((r[9] ?? "").trim())).length;
    const pass = decided.length === rows.length ? errors <= state.bar.finalMaxErrors : undefined;
    mark(name, "done", { errors, decided: decided.length, findings: rows.length, pass });
    return console.log(`${name}: ${rows.length} findings, ${errors} confirmed meaning errors (bar ≤ ${state.bar.finalMaxErrors})`, pass === undefined ? "(decide every row first)" : pass ? "PASS" : "FAIL");
  }
  const U = units();
  const rnd = mulberry(hash(version + `|final200-round${n}`));
  const idx = U.map((_, i) => [rnd(), i] as const).sort((a, b) => a[0] - b[0]).slice(0, state.bar.finalN).map((x) => x[1]).sort((a, b) => a - b);
  const pick = idx.map((i) => U[i]);
  const fb = batches(pick, 200, 150_000);
  const letter = n === 2 ? "G" : "H";
  const names = fb.map((_, i) => `${letter}${String(i + 1).padStart(2, "0")}`);
  fb.forEach((b, i) => writeFileSync(path.join(fdir, `${names[i]}-packet.txt`), packetText(b), "utf8"));
  writeFileSync(path.join(fdir, "PROMPT.md"), reviewPrompt(`Final random-sample (round ${n})`, path.join(fdir, `${letter}.tsv`),
    `It holds a random sample of the whole text after another full pass. Read every verse against the source, clause by clause, as if nothing had been checked before.`), "utf8");
  mark(name, "waiting", { n: pick.length, batches: names });
  console.log(`${name}: ${pick.length} verses in ${names.join(", ")}; "Read ${rel(path.join(fdir, "PROMPT.md"))}. Your batch: ${names[0]}."`);
}
const stagePass2 = () => stagePassN(2), stageFinal2 = () => stageFinalN(2);
const stagePass3 = () => stagePassN(3), stageFinal3 = () => stageFinalN(3);

// ---------- decision records (per-verse translator's notes, machine-readable) ----------
/**
 * data/translation-notes/<version>.json, schema 2 (documented in docs/ai-translation-standard.md):
 *   { schema: 2, version, work, generated, about, notes: Note[] }
 *   Note = { book, chapter, verse, verses, source, chosen, earlier, alternatives, why, kind, stage, from }
 *     book/chapter      the folder and chapter in data/texts/<work>/<version>/
 *     verse             the first verse the note is about ("note" = the chapter's note); verses = every verse it covers
 *                       (identical notes in one chapter are merged into one, with the verse list)
 *     source            the source-language reading, when the log quotes it ("" if not)
 *     chosen            the words now in the text (the changed span plus a few words of context; "" for a note on the
 *                       source only); checked to occur in the current verse
 *     earlier           corrections only: the earlier draft's words at that place (shown as "Earlier draft:")
 *     alternatives      other renderings or readings considered and not used (a rejected proposal, a conjecture)
 *     why               one or two plain sentences for a reader, rewritten from the log by a Claude helper and checked
 *                       against it
 *     kind              variant (the source's wording is doubtful or differs between editions) | correction (an error
 *                       fixed) | ruling (a proposal decided against) | key-term | source-note (about what the source says)
 *     stage             draft | review | ruling, as the log shows
 *     from              the committed log it came from (a docs/ file)
 * Only real choices, never every verse; built only from logs that exist (never reconstructed from memory).
 */
type RawNote = { book: string; chapter: number; verse: string; source: string; chosen: string; earlier: string; alternatives: string[]; why: string; kind: string; stage: string; from: string };
type Note2 = Omit<RawNote, "why"> & { verses: string[]; why: string };
const ENGLISH_BOOKS: Record<string, string> = { Tobit: "tob", Judith: "jdt", Wisdom: "wis", Sirach: "sir", Baruch: "bar", "1 Macc": "1ma", "2 Macc": "2ma", "1 Maccabees": "1ma", "2 Maccabees": "2ma" };
const SCRIPT = "\\u0370-\\u03FF\\u1F00-\\u1FFF\\u0590-\\u05FF\\u0600-\\u06FF\\u1200-\\u139F\\u3400-\\u9FFF";
const SRC_RUN = new RegExp(`[${SCRIPT}][${SCRIPT}\\u0300-\\u036F\\u02BC'’ ·]*`, "gu");
/** Source-script words quoted in a log line, in order (the first is the source reading; later ones are usually conjectures). */
function scriptRuns(why: string) {
  return (why.match(SRC_RUN) ?? []).map((x) => x.trim().replace(/[\s·'’]+$/, "")).filter((x) => x.length > 1);
}
function refOf(part: string, id: string): { book: string; chapter: number; verse: string } | null {
  if (part.includes("/")) {
    const [b, ch] = part.split("/");
    return { book: b, chapter: +ch, verse: id };
  }
  const m = id.match(/^(\d+):(.+)$/);
  return m ? { book: part.split("-")[0], chapter: +m[1], verse: m[2] } : null;
}
const NOT_A_CHOICE = /^(style|grammar|spelling|minor|typo)/i;
const VARIANT = /other (editions|copies|manuscripts|readings?)|evident slip|misprint|corrupt|probably a (slip|misprint)|emend|conjectur|a slip for|copyist|variant/i;

function mdTables(file: string): (Record<string, string> & { _line: string })[] {
  if (!existsSync(file)) return [];
  const rows: (Record<string, string> & { _line: string })[] = [];
  let head: string[] | null = null;
  let heading = "";
  for (const l of readFileSync(file, "utf8").split(/\r?\n/)) {
    if (l.startsWith("#")) heading = l;
    if (!l.startsWith("|")) { head = null; continue; }
    const cells = l.slice(1, l.endsWith("|") ? -1 : undefined).split(/(?<!\\)\|/).map((c) => c.trim().replaceAll("\\|", "|"));
    if (!head) { head = cells.map((c) => c.toLowerCase()); continue; }
    if (cells.every((c) => /^-+$/.test(c))) continue;
    if (cells.some((c) => c.startsWith("~~"))) continue; // struck out: superseded by a later decision
    rows.push(Object.assign(Object.fromEntries(head.map((h, i) => [h, cells[i] ?? ""])), { _line: heading }));
  }
  return rows;
}

/** The changed span of two texts, with `ctx` words of context each side ("…" where cut). */
function span(a: string, b: string, ctx = 4): [string, string] {
  if (!a || !b) return [a, b];
  const wa = a.split(/\s+/), wb = b.split(/\s+/);
  let p = 0;
  while (p < wa.length && p < wb.length && wa[p] === wb[p]) p++;
  let s = 0;
  while (s < wa.length - p && s < wb.length - p && wa[wa.length - 1 - s] === wb[wb.length - 1 - s]) s++;
  const lo = Math.max(0, p - ctx);
  const cut = (w: string[]) => {
    const hi = Math.min(w.length, w.length - s + ctx);
    return (lo > 0 ? "…" : "") + w.slice(lo, hi).join(" ") + (hi < w.length ? "…" : "");
  };
  return wa.length + wb.length > 24 ? [cut(wa), cut(wb)] : [a, b];
}

const LOGDIR = () => path.join(ROOT, "docs", "translation-logs", version);

/** Copy this pass's review logs (our own words and our translation's text only) into the repo, so notes can cite them. */
function exportLogs() {
  const d = LOGDIR();
  const files: string[] = [];
  for (const stg of ["check", "xfam", "slant", "final", "pass2", "final2", "pass3", "final3"]) {
    const c = path.join(DIR, stg, "candidates.tsv");
    if (!existsSync(c)) continue;
    mkdirSync(d, { recursive: true });
    writeFileSync(path.join(d, `${stg}-findings.tsv`), `# ${version}: the ${stg} stage's proposed changes and the rulings on them (Dec 29 2026 second pass; scripts/translate/run.mts). Columns: stage, reviewer batch, part, verse, kind, old text, proposed text, reviewer's reason, decision, ruling note.\n` + readFileSync(c, "utf8"), "utf8");
    files.push(`${stg}-findings.tsv`);
  }
  const ap = path.join(DIR, "applied.tsv");
  if (existsSync(ap)) {
    mkdirSync(d, { recursive: true });
    writeFileSync(path.join(d, "applied.tsv"), `# ${version}: every change applied to the translation in the Dec 29 2026 second pass. Columns as in the findings files.\n` + readFileSync(ap, "utf8"), "utf8");
    files.push("applied.tsv");
  }
  return files;
}

/** The record's change tables. */
function docNotes(): RawNote[] {
  const out: RawNote[] = [];
  for (const r of mdTables(path.join(ROOT, T.record))) {
    if (!("verse" in r) || !("reason" in r || "kind" in r)) continue;
    const why = (r.reason ?? r.kind ?? "").replace(/\s+/g, " ").trim();
    if (!why || NOT_A_CHOICE.test(why)) continue;
    let oldT = r.old ?? "", newT = r.new ?? "";
    if (!("old" in r) && r.change) {
      const m = r.change.match(/^"(.+?)"\s*→\s*"(.+?)"/);
      if (!m) continue;
      [oldT, newT] = [m[1], m[2]];
    }
    // the record's "…" marks a cut quotation, not text
    const trimDots = (x: string) => x.replace(/^(…|\.\.\.)\s*/, "").replace(/\s*(…|\.\.\.)$/, "").trim();
    [oldT, newT] = [trimDots(oldT), trimDots(newT)];
    if (!oldT && !newT) continue;
    const file = r.file ?? r.book ?? "";
    let ref: { book: string; chapter: number; verse: string } | null = null;
    if (version.endsWith("-deut")) {
      if (file) ref = refOf(file, r.verse);
      else {
        const m = r.verse.match(/^(.+?) (\d+):(\d+\w*)$/);
        if (m && ENGLISH_BOOKS[m[1]]) ref = { book: ENGLISH_BOOKS[m[1]], chapter: +m[2], verse: m[3] };
      }
    } else if (version === "ai-qal") {
      if (r.lang && r.lang !== "en") continue;
      const m = r.verse.match(/^(\d)\.(\d+):(\d+)/);
      if (m) ref = { book: `qal-${m[1]}`, chapter: +m[2], verse: m[3] };
    } else if (["ai-meq", "ai-sin", "ai-gal"].includes(version)) {
      const want = version === "ai-meq" ? /^[123]mq/ : version === "ai-sin" ? /^sin-/ : /^galilee-en$/;
      if (!want.test(file)) continue;
      const fm = file.match(/^([123]mq)-(\d+)$/);
      if (fm) ref = { book: fm[1], chapter: +fm[2], verse: r.verse };
      else if (/^[123]mq$/.test(file)) { const m = r.verse.match(/^(\d+):(\d+)/); if (m) ref = { book: file, chapter: +m[1], verse: m[2] }; }
      else if (/^sin-/.test(file) && /^\d+$/.test(r.verse)) ref = { book: file, chapter: 1, verse: r.verse };
      else if (file === "galilee-en") { const m = r.verse.match(/^(\d+):(\d+)/); if (m) ref = { book: "gal", chapter: +m[1], verse: m[2] }; }
    }
    if (!ref) continue;
    if (ref.verse === "note") continue; // a change to a chapter note: the note itself is shown from data (dataNotes)
    const applied = !/NOT APPLIED/.test(why);
    const runs = scriptRuns(why);
    out.push({ ...ref, source: runs[0] ?? "", chosen: applied ? newT : oldT, earlier: applied ? oldT : "", alternatives: applied ? [] : [newT], why, kind: applied ? "correction" : "ruling", stage: applied ? "review" : "ruling", from: T.record });
  }
  return out;
}

function workOf(): string {
  if (version.endsWith("-deut")) return "bible";
  return readdirSync(path.join(ROOT, "data", "texts")).find((w) => existsSync(path.join(ROOT, "data", "texts", w, version))) ?? "";
}

/** Chapter notes already in the site's data ("2:5: the Greek here has ..."). The stage comes from the record section
 *  that mentions the verse (a review / decisions / fixes section = review; otherwise the drafting conventions = draft). */
function dataNotes(): RawNote[] {
  const out: RawNote[] = [];
  const d = path.join(ROOT, "data", "texts", workOf(), version);
  if (!existsSync(d)) return out;
  const rec = existsSync(path.join(ROOT, T.record)) ? readFileSync(path.join(ROOT, T.record), "utf8").split(/\r?\n/) : [];
  const stageFor = (ch: number, v: string) => {
    let heading = "";
    for (const l of rec) {
      if (l.startsWith("#")) heading = l;
      else if (new RegExp(`(^|[^\\d.])${ch}:${v}(?!\\d)`).test(l) && /note/i.test(l)) return /review|second pass|spot-check|fix|decision|final|change/i.test(heading) ? "review" : "draft";
    }
    return "draft";
  };
  for (const b of readdirSync(d)) {
    const bd = path.join(d, b);
    if (b.endsWith(".json")) continue;
    for (const f of readdirSync(bd).filter((f) => f.endsWith(".json"))) {
      const j = JSON.parse(readFileSync(path.join(bd, f), "utf8"));
      if (!j.note) continue;
      for (const m of String(j.note).matchAll(/(?:^|\s)(\d+):(\d+\w*)(?:[-–]\d+)?: (.+?)(?=\s\d+:\d+\w*: |$)/g)) {
        const why = m[3].trim();
        const runs = scriptRuns(why);
        const variant = VARIANT.test(why);
        out.push({ book: b, chapter: +m[1], verse: m[2], source: runs[0] ?? "", chosen: "", earlier: "", alternatives: variant ? [...new Set(runs.slice(1).filter((x) => x !== runs[0]))] : [], why, kind: variant ? "variant" : "source-note", stage: stageFor(+m[1], m[2]), from: T.record });
      }
    }
  }
  return out;
}

const whyKey = (n: RawNote) => String(hash(JSON.stringify([n.book, n.chapter, n.verse, n.kind, n.why])));

function stageNotes() {
  const logs = exportLogs();
  const raw: RawNote[] = [...dataNotes(), ...docNotes()];
  const stageName: Record<string, string> = { check: "review", final: "review", slant: "review", xfam: "ruling", pass2: "review", final2: "review", pass3: "review", final3: "review" };
  const appliedRows = tsvRows(path.join(DIR, "applied.tsv"));
  appliedRows.forEach((r, i) => {
    const [stg, , part, id, kind, old, reason0 = ""] = [r[0], r[1], r[2], r[3], r[4], r[5], r[7]];
    let nw = r[6];
    const reason = reason0;
    if (NOT_A_CHOICE.test(kind)) return;
    // a later applied fix in the same verse may have changed these words (hadith, Dec 30: Muslim 1:21's gloss was put
    // in brackets afterwards): carry the later fixes into the quoted words, so the note is not lost
    for (const later of appliedRows.slice(i + 1)) if (later[2] === part && later[3] === id && nw.includes(later[5])) nw = nw.replace(later[5], () => later[6]);
    const ref = refOf(part, id);
    // the ruler's note joins the reason when it says something a reader needs (a possible slip, a literal choice)
    const rn = (r[9] ?? "").trim();
    const why = /slip|misprint|literal|note|uncertain|unsure/i.test(rn) ? `${kind}: ${reason} || ruling: ${rn}` : `${kind}: ${reason}`;
    if (ref) raw.push({ ...ref, source: scriptRuns(reason)[0] ?? "", chosen: nw, earlier: old, alternatives: [], why, kind: "correction", stage: stageName[stg] ?? "review", from: `docs/translation-logs/${version}/applied.tsv` });
  });
  for (const stg of ["check", "xfam", "slant", "final", "pass2", "final2", "pass3", "final3"]) {
    for (const r of tsvRows(path.join(DIR, stg, "candidates.tsv")).slice(1)) {
      if (!/^no\b/i.test((r[8] ?? "").trim()) || !(r[9] ?? "").trim()) continue;
      const ref = refOf(r[2], r[3]);
      if (ref) raw.push({ ...ref, source: scriptRuns(r[7] ?? "")[0] ?? "", chosen: r[5], earlier: "", alternatives: [r[6]], why: `proposed: ${r[7]} || ruled: ${r[9]}`, kind: "ruling", stage: "ruling", from: `docs/translation-logs/${version}/${stg}-findings.tsv` });
    }
  }
  // only real verses; chosen must be in the verse now (a later fix may have replaced it)
  const cur = new Map<string, string>();
  for (const u of units()) { const r = refOf(u.part, u.id); if (r) cur.set(`${r.book}|${r.chapter}|${r.verse}`, u.tr); }
  // chapter notes count as "verse" note: their text is the chapter's note in data/texts
  const nd = path.join(ROOT, "data", "texts", workOf(), version);
  if (existsSync(nd)) for (const b of readdirSync(nd)) {
    if (b.endsWith(".json")) continue;
    for (const f of readdirSync(path.join(nd, b)).filter((f) => f.endsWith(".json"))) {
      const j = JSON.parse(readFileSync(path.join(nd, b, f), "utf8"));
      if (j.note) cur.set(`${b}|${parseInt(f)}|note`, String(j.note));
    }
  }
  const dropped: string[] = [];
  const kept = raw.filter((n) => {
    const t = cur.get(`${n.book}|${n.chapter}|${n.verse}`);
    if (t === undefined) return dropped.push(`${n.book} ${n.chapter}:${n.verse} (no such verse or chapter note)`), false;
    if (n.chosen && t !== undefined && !t.includes(n.chosen)) return dropped.push(`${n.book} ${n.chapter}:${n.verse} (chosen text not in the verse now)`), false;
    return true;
  });
  if (dropped.length) console.log(`notes: left out ${dropped.length}:`, dropped.slice(0, 10).join("; "));
  for (const n of kept) [n.earlier, n.chosen] = span(n.earlier, n.chosen);
  for (const n of kept) if (n.alternatives.length === 1 && n.chosen) [n.chosen, n.alternatives[0]] = span(n.chosen, n.alternatives[0]);
  // plain-English "why": a Claude helper rewrites each log line once (cached by content); the file waits until all are done
  const ndir = path.join(DIR, "notes");
  mkdirSync(ndir, { recursive: true });
  const wp = path.join(ndir, "why.tsv");
  const done = new Map(tsvRows(wp).map((r) => [r[0], r[1]]));
  const need = kept.filter((n) => !done.has(whyKey(n)));
  if (need.length) {
    writeFileSync(path.join(ndir, "WHY-packet.tsv"), need.map((n) => [whyKey(n), `${n.book} ${n.chapter}:${n.verse}`, n.kind, n.chosen, n.earlier || n.alternatives.join(" / "), n.why.replace(/\s+/g, " ")].join("\t")).join("\n") + "\n", "utf8");
    writeFileSync(path.join(ndir, "WHY-PROMPT.md"), `# Plain-English "why" lines for translator's notes: ${T.title} (${version})
Repo: ${ROOT} (public). Edit nothing but your output file; do not commit.
Packet: ${rel(path.join(ndir, "WHY-packet.tsv"))}, TAB-separated: id, verse, kind, chosen (words now in the text), earlier or alternative words, the log's reason.
Readers of the ${langName(T)} text will see each note on tap, marked AI-made. For EACH line write one or two short, plain sentences
saying why, faithful to the log's reason and adding nothing it doesn't say: name the ${T.srcLang} words where the log quotes
them, say what they mean, and what the text now does. No shorthand ("GRC", "TR", "person:", "kept:", "taste"), no reviewer
or batch names, no "the log says". For a ruling, say what was proposed and why the text was kept. Kinds: correction (an
earlier draft was wrong and was fixed), ruling (a proposed change was not made), variant (the source's wording is
doubtful or differs between editions), source-note (about what the source itself says).
Append to ${rel(wp)} one line per id: <id>\\t<plain why>. End with #DONE <count>. Then report the count.
`, "utf8");
    mark("notes", "waiting", { need: need.length, logs });
    return console.log(`notes: ${need.length} "why" lines need a plain-English rewrite: "Read ${rel(path.join(ndir, "WHY-PROMPT.md"))} and follow it." Then rerun --stage notes.`);
  }
  // merge identical notes within a chapter
  const groups = new Map<string, Note2>();
  for (const n of kept) {
    const why = done.get(whyKey(n))!.trim();
    const k = JSON.stringify([n.book, n.chapter, n.kind, n.stage, n.source, n.chosen, n.earlier, n.alternatives, why]);
    const g = groups.get(k);
    if (g) { if (!g.verses.includes(n.verse)) g.verses.push(n.verse); continue; }
    groups.set(k, { ...n, why, verses: [n.verse] });
  }
  const num = (v: string) => (v === "note" ? -1 : parseInt(v));
  const notes = [...groups.values()].map((g) => ({ ...g, verses: g.verses.sort((a, b) => num(a) - num(b) || a.localeCompare(b)), verse: g.verses.sort((a, b) => num(a) - num(b) || a.localeCompare(b))[0] }));
  notes.sort((a, b) => a.book.localeCompare(b.book) || a.chapter - b.chapter || num(a.verse) - num(b.verse) || a.verse.localeCompare(b.verse));
  const order = ["book", "chapter", "verse", "verses", "source", "chosen", "earlier", "alternatives", "why", "kind", "stage", "from"] as const;
  const outNotes = notes.map((n) => Object.fromEntries(order.map((k) => [k, n[k]])));
  const out = { schema: 2, version, work: workOf(), generated: new Date().toISOString().slice(0, 10), about: "Translator's notes for an AI translation: real choices only (variants, corrections, rulings, notes on the source), taken from the logs kept in the repo. AI-made; no human translator has checked them.", notes: outNotes };
  const p = path.join(ROOT, "data", "translation-notes", `${version}.json`);
  writeJson(p, out);
  mark("notes", "done", { notes: notes.length, leftOut: dropped.length, logs });
  console.log(`notes: ${notes.length} decision records -> ${rel(p)}`, JSON.stringify(notes.reduce((m: Record<string, number>, n) => ((m[n.kind] = (m[n.kind] ?? 0) + 1), m), {})));
}

// ---------- report ----------
function stageReport() {
  const s = state.stages;
  const applied = tsvRows(path.join(DIR, "applied.tsv"));
  // a fix the ruler marked "MINOR:" (a particle or nuance that does not change what is said) is counted apart, as
  // `minor`, not among the fixes (hadith, Dec 30: the methods page must not call a MINOR fix a real error)
  const isMinor = (r: string[]) => /^minor\b/i.test((r[9] ?? "").trim());
  const by = (stage: string) => {
    const m: Record<string, number> = {};
    for (const r of applied.filter((r) => r[0] === stage && !isMinor(r))) m[r[4]] = (m[r[4]] ?? 0) + 1;
    return m;
  };
  const minorOf = (stage: string) => applied.filter((r) => r[0] === stage && isMinor(r)).length || undefined;
  // fixes the coordinating session added itself (reviewer "coord"), not proposed by a reviewer: counted so the page can say so
  const coordOf = (stage: string) => applied.filter((r) => r[0] === stage && r[1] === "coord" && !isMinor(r)).length || undefined;
  const U = units();
  const rec = {
    version,
    updated: new Date().toISOString().slice(0, 10),
    brief: T.brief.status,
    verses: U.length,
    bar: state.bar?.text,
    priorChecked: s.check?.prior ?? 0,
    fullCheck: s.check ? { verses: s.check.verses, batches: (s.check.batches as string[] | undefined)?.length, plants: s.check.plants, caught: s.check.caught, caughtByKind: s.check.caughtByKind, fixes: by("check"), minor: minorOf("check"), coord: coordOf("check") } : undefined,
    xfam: s.xfam ? { model: s.xfam.model ?? (s.xfam as { why?: string }).why, mode: s.xfam.mode, verses: s.xfam.verses, flags: s.xfam.flags, falseAlarms: s.xfam.ruledOk, fixes: by("xfam"), status: s.xfam.status } : undefined,
    slant: s.slant ? { verses: s.slant.verses, findings: s.slant.candidates, fixes: by("slant") } : undefined,
    final: s.final ? { n: s.final.n, errors: s.final.errors, pass: s.final.pass, fixes: by("final"), minor: minorOf("final"), coord: coordOf("final") } : undefined,
    // further rounds, run only because a final sample failed the frozen bar: every verse read again, then a new sample
    // a round may be a new sample only, with no further full pass (hadith, Dec 30: round 3, after round 2's sample was
    // re-counted under the bracket rule): then it has no verses/batches of its own
    rounds: [2, 3].filter((n) => s[`pass${n}`] || s[`final${n}`]).map((n) => ({
      round: n,
      verses: s[`pass${n}`]?.verses,
      batches: (s[`pass${n}`]?.batches as string[] | undefined)?.length,
      sampleOnly: s[`pass${n}`] ? undefined : true,
      fixes: by(`pass${n}`),
      minor: minorOf(`pass${n}`),
      coord: coordOf(`pass${n}`),
      final: s[`final${n}`] ? { n: s[`final${n}`].n, errors: s[`final${n}`].errors, pass: s[`final${n}`].pass, fixes: by(`final${n}`), minor: minorOf(`final${n}`), coord: coordOf(`final${n}`) } : undefined,
    })),
  };
  const jp = path.join(ROOT, "src", "lib", "ai-translation-checks.json");
  const all = readJson<Record<string, unknown>>(jp, {});
  all[version] = rec;
  writeJson(jp, Object.fromEntries(Object.entries(all).sort()));
  const table = ["| Stage | Verse | Kind | Old | New | Reason |", "|---|---|---|---|---|---|",
    ...applied.map((r) => `| ${r[0]} | ${r[2]} ${r[3]} | ${r[4]} | ${r[5].replaceAll("|", "\\|")} | ${r[6].replaceAll("|", "\\|")} | ${(r[7] ?? "").replaceAll("|", "\\|")} |`)].join("\n");
  setSection("report", `### Second pass (Dec 29): results (written by scripts/translate/run.mts)\n\n\`\`\`json\n${JSON.stringify(rec, null, 1)}\n\`\`\`\n\n${applied.length ? table : "No changes applied."}`, false);
  mark("report", "done");
  console.log(JSON.stringify(rec, null, 1));
}

function status() {
  console.log(`${version}: ${T.title}; record ${T.record}; brief ${T.brief.status}`);
  for (const s of STAGES) console.log(`  ${s.padEnd(7)} ${state.stages[s] ? `${state.stages[s].status} ${JSON.stringify(Object.fromEntries(Object.entries(state.stages[s]).filter(([k]) => !["status", "at", "batches", "read"].includes(k))))}` : "-"}`);
}

const run: Record<string, () => unknown> = { brief: stageBrief, bar: stageBar, draft: stageDraft, plant: stagePlant, check: stageCheck, xfam: stageXfam, slant: stageSlant, rule: stageRule, apply: stageApply, final: stageFinal, pass2: stagePass2, final2: stageFinal2, pass3: stagePass3, final3: stageFinal3, notes: stageNotes, report: stageReport };
if (!stageArg) status();
else if (!run[stageArg]) throw new Error(`unknown stage ${stageArg}: ${STAGES.join(", ")}`);
else await run[stageArg]();
