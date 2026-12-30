/**
 * The translation pipeline's shared parts (scripts/translate/run.mts): the texts it knows (adapters), the cache, the
 * local-model (Ollama) calls, the heavy-jobs row, and small helpers. See run.mts for the stages.
 *
 * A text is a list of units (a verse, or a paragraph for prose works): { part, id, src, tr }. `part` is the file the
 * unit lives in (a Deuterocanon part file, a chapter), `id` the verse id inside it, `src` the source-language text it
 * was translated from, `tr` our AI translation. Every adapter knows how to load its units, where its record (the doc
 * in docs/) is, and how to write a fix back to the file the site is built from, then rebuild (`apply`).
 */
import { execSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync, appendFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

export const ROOT = path.resolve(import.meta.dirname, "..", "..");
export const CACHE = path.join(ROOT, ".cache-translate");
/** Planted errors are kept OUTSIDE the repo, so a reviewer working in the repo can never read the answer key. */
export const SECRET = path.join(os.homedir(), ".translate-plants");
export const HEAVY = path.join(ROOT, "..", "Claude HQ", "state", "heavy-jobs.md");
export const OLLAMA = process.env.OLLAMA_HOST ?? "http://127.0.0.1:11434";

export type Unit = { part: string; id: string; src: string; tr: string };
export type Change = { part: string; id: string; old: string; new: string };
export type Lang = "es" | "fr" | "de" | "it" | "ru" | "en";

export type Text = {
  version: string;
  title: string;
  /** Target language of our translation. */
  target: Lang;
  /** Source language, in words (for prompts). */
  srcLang: string;
  /** Short code of the source language for the local model prompts ("grc", "lzh", "es", "fr", "ar", "gez"). */
  srcCode: string;
  /** The record (docs/...), where the frozen bar and the report go. */
  record: string;
  /** What reviewers must read first for the conventions (paths, sections). */
  conventions: string;
  /** Was a brief written and kept BEFORE drafting? Never written after the fact. */
  brief: { status: "kept" | "kept privately (not in the repository)" | "not kept" | "thin" | "none recorded"; path?: string; note: string };
  load(): Unit[];
  /** Verses already read in full against the source by an earlier pass (left out of the full check). */
  priorChecked?(u: Unit): boolean;
  priorNote?: string;
  /** English reference translation of the same source (for triaging back-translations), keyed part|id. */
  reference?(): Map<string, string>;
  referenceName?: string;
  /** Write fixes to the source-of-truth files, then rebuild the site's data. Throws if this text can't be fixed here. */
  apply?(changes: Change[]): void;
  /** A house rule on supplied words, given word for word to rulers (rule stage), where the text has one. */
  bracketRule?: string;
  /** Words in the source that mark doctrine-sensitive verses (slant stage), and named verses always included. */
  slantTerms?: RegExp;
  slantVerses?: string[];
  /** The local model for the cross-family pass, and how: "bt" (back-translate the AI text, compare with reference) or
   *  "check" (the local model reads source + English and flags mismatches). "none" with a reason when no local model
   *  can read the source. */
  xfam: { mode: "bt"; model: string } | { mode: "check"; model: string } | { mode: "none"; reason: string };
};

export const key = (u: { part: string; id: string }) => `${u.part}|${u.id}`;

// ---------- small helpers ----------
export function readJson<T>(p: string, d: T): T {
  return existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as T) : d;
}
export function writeJson(p: string, v: unknown) {
  mkdirSync(path.dirname(p), { recursive: true });
  writeFileSync(p, JSON.stringify(v, null, 1) + "\n", "utf8");
}
export function tsvRows(p: string): string[][] {
  if (!existsSync(p)) return [];
  return readFileSync(p, "utf8").split(/\r?\n/).filter((l) => l.trim() && !l.startsWith("#")).map((l) => l.split("\t"));
}
export function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.codePointAt(0)!, 16777619) >>> 0;
  return h;
}
export function sh(cmd: string) {
  console.log("$ " + cmd);
  execSync(cmd, { cwd: ROOT, stdio: "inherit" });
}

// ---------- adapters ----------
const DEUT_PARTS = ["tob", "jdt", "wis", "sir-1", "sir-2", "sir-3", "sir-4", "bar", "1ma-1", "1ma-2", "1ma-3", "2ma-1", "2ma-2"];
const book = (part: string) => part.split("-")[0];

function linesFile(p: string): [string, string][] {
  const out: [string, string][] = [];
  for (const l of readFileSync(p, "utf8").split(/\r?\n/)) {
    if (l.startsWith("## ")) break; // a "## Notes" section is not imported
    const i = l.indexOf("\t");
    if (i > 0 && /^\d/.test(l)) out.push([l.slice(0, i), l.slice(i + 1)]);
  }
  return out;
}

/** Edit "<id>\t<text>" files: each change's old text must occur exactly once in that verse. */
function editLineFiles(changes: Change[], fileOf: (part: string) => string) {
  const byPart = new Map<string, Change[]>();
  for (const c of changes) byPart.set(c.part, [...(byPart.get(c.part) ?? []), c]);
  for (const [part, cs] of byPart) {
    const f = fileOf(part);
    const ls = readFileSync(f, "utf8").split("\n");
    for (const c of cs) {
      const i = ls.findIndex((l) => l.startsWith(c.id + "\t"));
      if (i < 0) throw new Error(`no verse ${part} ${c.id} in ${f}`);
      const [vid, t] = [ls[i].slice(0, c.id.length), ls[i].slice(c.id.length + 1)];
      if (t.split(c.old).length !== 2) {
        if (t.includes(c.new) && !t.includes(c.old)) continue; // already applied
        throw new Error(`${part} ${c.id}: old text found ${t.split(c.old).length - 1} times: ${c.old}`);
      }
      ls[i] = vid + "\t" + t.replace(c.old, () => c.new);
    }
    writeFileSync(f, ls.join("\n"), "utf8");
  }
}

/** Edit our JSON chapter files in place (texts with no build script, e.g. Mencius): only the "t" string changes. */
function editJsonChapters(changes: Change[], fileOf: (part: string) => string) {
  for (const c of changes) {
    const f = fileOf(c.part);
    const ls = readFileSync(f, "utf8").split("\n");
    const re = new RegExp(`^\\{"v": ?"${c.id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}",`);
    const i = ls.findIndex((l) => re.test(l));
    if (i < 0) throw new Error(`no verse ${c.part} ${c.id} in ${f}`);
    const trailing = ls[i].endsWith(",") ? "," : "";
    const obj = JSON.parse(trailing ? ls[i].slice(0, -1) : ls[i]);
    if (obj.t.split(c.old).length !== 2) {
      if (obj.t.includes(c.new) && !obj.t.includes(c.old)) continue;
      throw new Error(`${c.part} ${c.id}: old text found ${obj.t.split(c.old).length - 1} times: ${c.old}`);
    }
    obj.t = obj.t.replace(c.old, () => c.new);
    const spaced = /^\{"v": "/.test(ls[i]);
    let s = JSON.stringify(obj);
    if (spaced) s = `{"v": ${JSON.stringify(obj.v)}, "t": ${JSON.stringify(obj.t)}}`;
    ls[i] = s + trailing;
    writeFileSync(f, ls.join("\n"), "utf8");
  }
}

/** Edit the one line of a plain-text source of truth that holds `old` (for texts whose importer reads such files).
 *  If several lines hold it, the one whose number matches the verse id is used; anything else is an error. */
function editTruthLine(c: Change, file: string) {
  const ls = readFileSync(file, "utf8").split("\n");
  let hits = ls.map((l, i) => [l, i] as const).filter(([l]) => l.split("\t").slice(1).join("\t").includes(c.old));
  if (hits.length > 1) {
    const ch = c.part.split("/")[1];
    hits = hits.filter(([l]) => [c.id, `${ch}:${c.id}`, `${ch}.${c.id}`].includes(l.split("\t")[0]) || (!!ch && new RegExp(`(^|[.-])${ch}[:.]${c.id}$`).test(l.split("\t")[0])));
  }
  if (hits.length !== 1) {
    if (ls.some((l) => l.includes(c.new)) && !ls.some((l) => l.includes(c.old))) return;
    throw new Error(`${c.part} ${c.id}: old text on ${hits.length} lines of ${file}: ${c.old}`);
  }
  const [l, i] = hits[0];
  const [n, ...rest] = l.split("\t");
  const t = rest.join("\t");
  if (t.split(c.old).length !== 2) throw new Error(`${c.part} ${c.id}: old text found ${t.split(c.old).length - 1} times on one line`);
  ls[i] = [n, t.replace(c.old, () => c.new)].join("\t");
  writeFileSync(file, ls.join("\n"), "utf8");
}
const ETH_TRUTH = path.join(ROOT, "data", "ai-translations", "ethiopian-b2");

function jsonPairs(work: string, ai: string, src: string, partFilter?: (book: string) => boolean): Unit[] {
  const out: Unit[] = [];
  const base = path.join(ROOT, "data", "texts", work, ai);
  for (const b of readdirSync(base)) {
    if (partFilter && !partFilter(b)) continue;
    const chs = readdirSync(path.join(base, b)).filter((f) => f.endsWith(".json")).map((f) => +f.slice(0, -5)).sort((x, y) => x - y);
    for (const ch of chs) {
      const a = JSON.parse(readFileSync(path.join(base, b, ch + ".json"), "utf8"));
      const sp = path.join(ROOT, "data", "texts", work, src, b, ch + ".json");
      const s = existsSync(sp) ? JSON.parse(readFileSync(sp, "utf8")) : { verses: [] };
      const sm = new Map<string, string>(s.verses.map((v: { v: string; t: string }) => [v.v, v.t]));
      for (const v of a.verses) out.push({ part: `${b}/${ch}`, id: v.v, src: sm.get(v.v) ?? "", tr: v.t });
    }
  }
  return out;
}

const GREEK_SLANT =
  /κύρι|θε[όοὸῷῶ]|Θε|παντοκράτ|ὕψιστ|δεσπότ|πνε[ῦυ]μ|σοφί|λόγ[οῳ]|νόμ|διαθήκ|ἔλε[οη]|ἐλεημοσύν|ἁμαρτ|δικαιοσύν|ᾅδ|ἀνάστασ|ἐξιλασ|ἱλασ|σωτηρ|σώζ|μεσίτ|ἄγγελ|δαιμόν|προσευχ|εἰδωλ|ψυχ|ἀθανασ|ἀφθαρσ|μονογεν|υἱ[ὸοῷ]ς? (?:θεοῦ|Θεοῦ)|Ἰσραήλ/;
/** Verses that readers dispute (doctrine, the canon debates), always in the slant check for the Deuterocanon. */
const DEUT_DISPUTED = [
  "tob|12:9", "tob|12:12", "tob|12:15", "tob|4:10", "tob|4:11", "tob|4:17", "tob|3:17", "tob|13:2",
  "wis|2:12", "wis|2:13", "wis|2:16", "wis|2:17", "wis|2:18", "wis|2:20", "wis|2:23", "wis|2:24", "wis|3:1", "wis|3:4", "wis|7:25", "wis|7:26", "wis|8:19", "wis|8:20", "wis|9:15", "wis|11:17", "wis|14:1", "wis|18:15",
  "sir-1|1:1", "sir-1|3:3", "sir-1|3:30", "sir-2|15:14", "sir-2|24:3", "sir-2|24:8", "sir-2|24:9", "sir-2|24:23", "sir-3|25:24", "sir-3|29:12", "sir-4|46:20", "sir-4|48:10", "sir-4|51:10",
  "bar|3:36", "bar|3:37", "bar|3:38", "bar|4:1",
  "2ma-1|7:9", "2ma-1|7:14", "2ma-1|7:23", "2ma-1|7:28", "2ma-1|7:29", "2ma-1|7:37", "2ma-2|12:42", "2ma-2|12:43", "2ma-2|12:44", "2ma-2|12:45", "2ma-2|15:12", "2ma-2|15:13", "2ma-2|15:14", "2ma-2|15:38", "2ma-2|15:39",
  "1ma-1|1:15", "1ma-1|1:54", "1ma-1|2:52", "1ma-1|4:46", "1ma-3|14:41", "jdt|9:11", "jdt|16:17",
];

const DEUT_SAMPLES: Record<string, Record<string, (number | [number, number, number])[]>> = {
  // the first passes' samples (whole chapters, or [chapter, from, to]), from the records
  es: { tob: [1, 3, 6], jdt: [2, 8], wis: [7, 13], sir: [1, 19, 30, 44, 50], bar: [3, [6, 1, 30]], "1ma": [1, 9, 14], "2ma": [7, 12] },
  fr: { tob: [2, 7, 11], jdt: [2, 7, 12], wis: [3, 10, 18, [2, 7, 7]], sir: [1, 9, 24, 33, 38, 45], bar: [1, [6, 31, 73]], "1ma": [2, 6, 11, 15], "2ma": [3, 10, 14] },
  de: { tob: [2, 7, 11], jdt: [2, 7, 12], wis: [3, 10, 18], sir: [1, 9, 24, 33, 38, 45], bar: [1, [6, 31, 73]], "1ma": [2, 6, 11, 15], "2ma": [3, 10, 14] },
};

function deut(lang: Exclude<Lang, "en">, version: string, title: string, record: string, brief: Text["brief"]): Text {
  const dir = path.join(ROOT, "data", "ai-translations", `deut-${lang}`);
  const greekDir = [path.join(ROOT, "data", "raw", "deut-ru", "src"), path.join(ROOT, "data", "raw", "deut-it", "src")].find(existsSync)!;
  const sample = DEUT_SAMPLES[lang];
  const names = { es: "Spanish", fr: "French", de: "German", it: "Italian", ru: "Russian" } as const;
  return {
    version, title, target: lang, srcLang: "Greek (Septuagint)", srcCode: "grc", record,
    conventions: `${record} (the conventions at the top: register, spelling, the divine name, names; and "The Greek on disk decides" / "Decisions": those are choices, not errors)`,
    brief,
    load() {
      const out: Unit[] = [];
      for (const part of DEUT_PARTS) {
        const gr = new Map(linesFile(path.join(greekDir, part + ".txt")));
        for (const [id, tr] of linesFile(path.join(dir, part + ".txt"))) out.push({ part, id, src: gr.get(id) ?? "", tr });
      }
      return out;
    },
    priorChecked: sample
      ? (u) => {
          const [ch, v] = u.id.split(":");
          return (sample[book(u.part)] ?? []).some((s) => (typeof s === "number" ? s === +ch : s[0] === +ch && parseInt(v) >= s[1] && parseInt(v) <= s[2]));
        }
      : undefined,
    priorNote: sample ? "the first pass's sample (whole chapters, listed in the record)" : undefined,
    reference() {
      const m = new Map<string, string>();
      for (const part of DEUT_PARTS) {
        const b = book(part);
        const bd = path.join(ROOT, "data", "texts", "bible", "brenton", b);
        for (const [id] of linesFile(path.join(dir, part + ".txt"))) {
          const [ch, v] = id.split(":");
          const f = path.join(bd, ch + ".json");
          if (!existsSync(f)) continue;
          const j = JSON.parse(readFileSync(f, "utf8"));
          const hit = j.verses.find((x: { v: string }) => x.v === v);
          if (hit) m.set(`${part}|${id}`, hit.t);
        }
      }
      return m;
    },
    referenceName: "Brenton's English Septuagint (1844, public domain; same Greek edition)",
    apply(changes) {
      editLineFiles(changes, (part) => path.join(dir, part + ".txt"));
      sh("npx tsx scripts/import-gap-fill.ts");
    },
    slantTerms: GREEK_SLANT,
    slantVerses: DEUT_DISPUTED,
    // the same verse in the fully checked Italian and Russian, for the rulers to compare
    siblings: () =>
      (["it", "ru"] as const).filter((l) => l !== lang).map((l) => {
        const m = new Map<string, string>();
        for (const part of DEUT_PARTS) for (const [id, t] of linesFile(path.join(ROOT, "data", "ai-translations", `deut-${l}`, part + ".txt"))) m.set(`${part}|${id}`, t);
        return m;
      }),
    xfam: { mode: "bt", model: "translategemma:12b" },
    // keep names on the object for prompts
    ...{ langName: names[lang] },
  } as Text;
}

const ETH_POLICY = "docs/ethiopian-b2-second-pass.md (the policy at the top: [brackets] for supplied words, negatives never dropped or added, emendations only in chapter notes)";

export const TEXTS: Record<string, Text> = {
  "rvr1909-ai-deut": deut("es", "rvr1909-ai-deut", "Deuterocanon in Spanish (RVR 1909 style)", "docs/gap-fill-deut-es.md", { status: "not kept", note: "A written brief was used (data/raw/deut-es/BRIEF.txt, git-ignored) and is not kept; the record keeps its rules." }),
  "lsg1910-ai-deut": deut("fr", "lsg1910-ai-deut", "Deuterocanon in French (Segond 1910 style)", "docs/gap-fill-deut-fr.md", { status: "not kept", note: "A written brief was used and is not kept; the record keeps the conventions." }),
  "luther1912-ai-deut": deut("de", "luther1912-ai-deut", "Deuterocanon in German (Luther 1912 style)", "docs/gap-fill-deut-de.md", { status: "not kept", note: "A written brief was used and is not kept; the record keeps the conventions." }),
  "diodati-ai-deut": deut("it", "diodati-ai-deut", "Deuterocanon in Italian (Diodati style)", "docs/gap-fill-deut-it.md", { status: "kept privately (not in the repository)", path: "data/raw/deut-it/BRIEF.txt", note: "Full brief kept (git-ignored copy on the build PC; its rules are in the record)." }),
  "synodal-ai-deut": deut("ru", "synodal-ai-deut", "Deuterocanon in Russian (Synodal style)", "docs/gap-fill-deut-ru.md", { status: "kept privately (not in the repository)", path: "data/raw/deut-ru/BRIEF.txt", note: "Full brief kept (git-ignored copy on the build PC; its rules are in the record)." }),
  "ai-men": {
    version: "ai-men", title: "Mencius", target: "en", srcLang: "Classical Chinese", srcCode: "lzh", record: "docs/mencius-second-pass.md",
    conventions: "docs/mencius-second-pass.md (no brief was recorded: judge only whether the English says what the Chinese says; a plain modern English rendering is the style; romanisation is pinyin)",
    brief: { status: "none recorded", note: "No brief or glossary is recorded." },
    load: () => jsonPairs("mencius", "ai-men", "mencius-zh"),
    apply(changes) {
      editJsonChapters(changes, (part) => path.join(ROOT, "data", "texts", "mencius", "ai-men", part + ".json"));
    },
    slantTerms: /天|帝|鬼|神|命|性|仁|義|禮|聖|道|王|民|誅|弒|君/,
    slantVerses: [],
    xfam: { mode: "check", model: "qwen3.5-9b-40k" },
  },
  "ai-popol": {
    version: "ai-popol", title: "Popol Vuh", target: "en", srcLang: "Spanish (Ximénez, 1857 ed.)", srcCode: "es", record: "docs/popol-vuh-second-pass.md",
    conventions: "docs/popol-vuh-second-pass.md (no brief was recorded: judge only whether the English says what Ximénez's Spanish says; K'iche' names are kept as Ximénez spells them; Ximénez's own glosses in parentheses are part of his text)",
    brief: { status: "none recorded", note: "No brief for the translation is recorded (the Spanish cleaning is in its import script)." },
    load: () => jsonPairs("popol-vuh-full", "ai-popol", "ximenez"),
    apply(changes) {
      const enDir = path.join(ROOT, "data", "raw", "popol-vuh", "ai-en");
      const chs = new Set<number>();
      for (const c of changes) {
        const ch = +c.part.split("/")[1];
        chs.add(ch);
        const f = path.join(enDir, ch + ".txt");
        const ls = readFileSync(f, "utf8").split("\n");
        let n = 0;
        const idx = ls.findIndex((l) => l.trim() && ++n === +c.id);
        if (idx < 0) throw new Error(`popol ${c.part} ${c.id}: no line`);
        if (ls[idx].split(c.old).length !== 2) {
          if (ls[idx].includes(c.new) && !ls[idx].includes(c.old)) continue;
          throw new Error(`popol ${c.part} ${c.id}: old text found ${ls[idx].split(c.old).length - 1} times`);
        }
        ls[idx] = ls[idx].replace(c.old, () => c.new);
        writeFileSync(f, ls.join("\n"), "utf8");
      }
      if (chs.size) sh(`python -I scripts/ai-translate/popol-vuh-ximenez.py en ${[...chs].sort((a, b) => a - b).join(" ")}`);
    },
    slantTerms: /Dios|Criador|Formador|Corazón del Cielo|demonio|diablo|infierno|Xibalbá|sacrific|ídolo|gentil|pecado|alma|Huracán/i,
    slantVerses: [],
    xfam: { mode: "check", model: "gemma4:12b" },
  },
  "ai-hnz": {
    version: "ai-hnz", title: "Huainanzi", target: "en", srcLang: "Classical Chinese", srcCode: "lzh", record: "docs/huainanzi-second-pass.md",
    conventions: "docs/huainanzi-glossary.md (the glossary and style guide: key terms have one rendering; [brackets] mark supplied words or a corrected reading of the Chinese)",
    brief: { status: "kept", path: "docs/huainanzi-glossary.md", note: "A written glossary and style guide, with chapter 1 as the model." },
    load: () => jsonPairs("huainanzi", "ai-hnz", "huainanzi-zh"),
    apply(changes) {
      editLineFiles(changes.map((c) => ({ ...c, part: c.part.split("/")[1] })), (ch) => path.join(ROOT, "data", "ai-translations", "huainanzi", ch + ".txt"));
      sh("npx tsx scripts/import-huainanzi.ts");
    },
    slantTerms: /天|帝|鬼|神|道|德|命|性|仁|義|聖|王|太一|陰陽/,
    slantVerses: [],
    xfam: { mode: "check", model: "qwen3.5-9b-40k" },
  },
  "ai-meq": {
    version: "ai-meq", title: "1-3 Meqabyan", target: "en", srcLang: "Ge'ez", srcCode: "gez", record: "docs/ethiopian-b2-second-pass.md", conventions: ETH_POLICY,
    slantTerms: /እግዚአብሔር|ክርስቶስ|ኢየሱስ|ማርያም|መንፈስ|ቅዱስ|ሥላሴ|ኃጢአት|ገሃነም|ሲኦል|ሰይጣን|ጣዖት|አይሁድ|ቤተ ክርስቲያን|ጥምቀት|ቍርባን|ንስሓ|ሃይማኖት/,
    slantVerses: [],
    brief: { status: "not kept", note: "The second-pass policy is written; the first brief is not kept." },
    load: () => jsonPairs("meqabyan", "ai-meq", "geez-meq"),
    apply(changes) {
      // the importer needs the git-ignored Ge'ez XML, not on this PC: edit the source of truth and the built JSON alike
      for (const c of changes) editTruthLine(c, path.join(ETH_TRUTH, "meqabyan", c.part.replace("/", "-") + ".txt"));
      editJsonChapters(changes, (part) => path.join(ROOT, "data", "texts", "meqabyan", "ai-meq", part + ".json"));
    },
    xfam: { mode: "none", reason: "no local model on this PC reads Ge'ez reliably (tested Dec 29: qwen3.5-9b misread a 1 Meqabyan verse; Ge'ez is not among translategemma's languages)" },
  },
  "ai-sin": {
    version: "ai-sin", title: "Sinodos (three parts)", target: "en", srcLang: "Ge'ez", srcCode: "gez", record: "docs/ethiopian-b2-second-pass.md", conventions: ETH_POLICY,
    slantTerms: /እግዚአብሔር|ክርስቶስ|ኢየሱስ|ማርያም|መንፈስ|ቅዱስ|ሥላሴ|ኃጢአት|ገሃነም|ሲኦል|ሰይጣን|ጣዖት|አይሁድ|ቤተ ክርስቲያን|ጥምቀት|ቍርባን|ንስሓ|ሃይማኖት/,
    slantVerses: [],
    brief: { status: "not kept", note: "The same policy as 1-3 Meqabyan; the first brief is not kept." },
    load: () => jsonPairs("sinodos", "ai-sin", "geez-sin"),
    apply(changes) {
      for (const c of changes) editTruthLine(c, path.join(ETH_TRUTH, "sinodos", c.part.split("/")[0] + ".txt"));
      editJsonChapters(changes, (part) => path.join(ROOT, "data", "texts", "sinodos", "ai-sin", part + ".json"));
    },
    xfam: { mode: "none", reason: "no local model on this PC reads Ge'ez reliably (tested Dec 29: qwen3.5-9b misread a 1 Meqabyan verse; Ge'ez is not among translategemma's languages)" },
  },
  "ai-gal": {
    version: "ai-gal", title: "The Testament in Galilee", target: "en", srcLang: "French (Guerrier, 1913)", srcCode: "fr", record: "docs/ethiopian-b2-second-pass.md", conventions: ETH_POLICY,
    slantTerms: /Dieu|Christ|Jésus|Seigneur|Marie|Vierge|Esprit|Trinité|péché|enfer|démon|diable|Satan|Juif|Église|baptême|eucharistie|pénitence|foi|hérétique|païen|idole/i,
    slantVerses: [],
    brief: { status: "not kept", note: "The same policy as 1-3 Meqabyan; the first brief is not kept." },
    load: () => jsonPairs("galilee", "ai-gal", "guerrier-gal"),
    apply(changes) {
      for (const c of changes) editTruthLine(c, path.join(ETH_TRUTH, "galilee", "galilee-en.txt"));
      sh("npx tsx scripts/import-galilee.ts");
    },
    xfam: { mode: "check", model: "gemma4:12b" },
  },
  "ai-qal": {
    version: "ai-qal", title: "Qalēmentos", target: "en", srcLang: "French (Grébaut, 1911-1928)", srcCode: "fr", record: "docs/ethiopian-clement-second-pass.md", conventions: "docs/ethiopian-clement-second-pass.md (policy at the top)",
    slantTerms: /Dieu|Christ|Jésus|Seigneur|Marie|Vierge|Esprit|Trinité|péché|enfer|démon|diable|Satan|Juif|Église|baptême|eucharistie|pénitence|foi|hérétique|païen|idole/i,
    slantVerses: [],
    brief: { status: "not kept", note: "The policy is written down; no separate brief is kept." },
    load: () => jsonPairs("qalementos", "ai-qal", "grebaut-qal"),
    apply(changes) {
      for (const c of changes) editTruthLine(c, path.join(ETH_TRUTH, "qalementos", "qalementos-en.txt"));
      sh("npx tsx scripts/import-qalementos.ts");
    },
    xfam: { mode: "check", model: "gemma4:12b" },
  },
  "hadith-en-ai": {
    version: "hadith-en-ai", title: "Hadith (book 1 of nine collections)", target: "en", srcLang: "Arabic", srcCode: "ar", record: "docs/hadith-second-pass.md", conventions: "the commit that added it (the chain of narrators is shortened to the narrator who reports the saying; repeated reports may be summarised)",
    slantTerms: /الله|النبي|رسول|الجنة|النار|كافر|كفر|يهود|نصار|جهاد|شرك|قتل|المرأة|نساء|الإيمان|الإسلام|ملائكة|الشيطان/,
    slantVerses: [],
    brief: { status: "thin", note: "the rules are recorded only in brief, in the commit that added it" },
    // Dec 30: the full pass counted unbracketed supplied words as errors and a sample ruler did not; one rule for both
    bracketRule:
      'words the English adds that the Arabic does not say, even if the Arabic implies them, must be in square brackets; added words NOT in brackets are a counted error (rule "yes", kind addition, never MINOR) unless they are purely grammatical (an article, a pronoun subject English needs, "to"/"of" a construction needs). Two examples from this text: "came to me the next morning" for fa-ghada \'alayya is an error and should be "came to me [the next] morning"; "grazes his flock around" for ka-l-ra\'i yar\'a is an error and should be "grazes [his flock] around".',
    load: () => jsonPairs("hadith", "hadith-en-ai", "hadith-ar"),
    apply(changes) {
      // the English exists only as built JSON (import-hadith.ts leaves it alone)
      editJsonChapters(changes, (part) => path.join(ROOT, "data", "texts", "hadith", "hadith-en-ai", part + ".json"));
    },
    xfam: { mode: "check", model: "gemma4:12b" },
  },
};

// The Italian and Russian were already read in full (every verse) before this pass: their cross-family pass is a fixed
// random sample, to keep the GPU time reasonable (said so in their records).
for (const v of ["diodati-ai-deut", "synodal-ai-deut"]) (TEXTS[v] as Text & { xfamSample?: number }).xfamSample = 1200;
// The Huainanzi's long passages make the local checker slow (~10 s each): a fixed random 300 of its 819.
(TEXTS["ai-hnz"] as Text & { xfamSample?: number }).xfamSample = 300;

export const langName = (t: Text) => (t as Text & { langName?: string }).langName ?? "English";

// ---------- Ollama ----------
export async function ollamaGenerate(model: string, prompt: string, opts: Record<string, unknown> = {}, think?: boolean): Promise<string> {
  const body: Record<string, unknown> = { model, prompt, stream: false, keep_alive: "10m", options: { temperature: 0, num_predict: 900, ...opts } };
  if (think !== undefined) body.think = think;
  for (let tries = 0; ; tries++) {
    try {
      const r = await fetch(`${OLLAMA}/api/generate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(900_000) });
      const j = (await r.json()) as { response?: string; error?: string };
      if (j.error) throw new Error(j.error);
      return j.response ?? "";
    } catch (e) {
      if (tries >= 3) throw e;
      await new Promise((res) => setTimeout(res, 5000));
    }
  }
}
export async function ollamaEmbed(model: string, input: string[]): Promise<number[][]> {
  const r = await fetch(`${OLLAMA}/api/embed`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model, input, keep_alive: "5m", truncate: true }) });
  const j = (await r.json()) as { embeddings: number[][]; error?: string };
  if (j.error) throw new Error(j.error);
  return j.embeddings;
}
export async function ollamaUnload(model: string) {
  try {
    await fetch(`${OLLAMA}/api/generate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model, keep_alive: 0 }) });
    console.log("unloaded", model);
  } catch (e) {
    console.log("unload failed", model, e);
  }
}

// ---------- heavy jobs (the shared-PC rules: a row before a GPU job, removed after; one GPU job at a time) ----------
export function gpuUsedMiB(): number {
  const r = spawnSync("nvidia-smi", ["--query-gpu=memory.used", "--format=csv,noheader,nounits"], { encoding: "utf8" });
  return r.status === 0 ? parseInt(r.stdout) : -1;
}
export function heavyRowAdd(tag: string, job: string, gpu: string, hours: number) {
  if (!existsSync(HEAVY)) return;
  const now = new Date();
  const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  const row = `| VA translate pipeline [${tag}] | ${job} | ${gpu} | ${fmt(now)} | ${fmt(new Date(now.getTime() + hours * 3600e3))} |`;
  heavyRowRemove(tag);
  const txt = readFileSync(HEAVY, "utf8");
  writeFileSync(HEAVY, txt.endsWith("\n") ? txt + row + "\n" : txt + "\n" + row + "\n", "utf8");
}
export function heavyRowRemove(tag: string) {
  if (!existsSync(HEAVY)) return;
  const txt = readFileSync(HEAVY, "utf8");
  const out = txt.split("\n").filter((l) => !l.includes(`[${tag}]`)).join("\n");
  if (out !== txt) writeFileSync(HEAVY, out, "utf8");
}
export function log(dir: string, msg: string) {
  mkdirSync(dir, { recursive: true });
  appendFileSync(path.join(dir, "log.txt"), `${new Date().toISOString()} ${msg}\n`, "utf8");
  console.log(msg);
}
